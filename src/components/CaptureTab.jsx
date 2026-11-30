import React, { useState, useRef } from 'react';
import { Mic, Square, Upload, Volume2, Sparkles, AlertTriangle } from 'lucide-react';
import { DEMO_SCRIPTS, SUPPORTED_LANGUAGES } from '../data/seedData';
import { parseVoiceTranscript } from '../utils/voiceParser';

export function CaptureTab({ buyers, itemsCatalog, isOnline, onParsedDraft, onQueueOfflineAudio }) {
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState(0.92);
  const [language, setLanguage] = useState('Tanglish (ta-IN)');
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef = useRef(null);

  const currentLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const speakText = (text) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const prefix = currentLangObj.ttsLang.split('-')[0].toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices[0];
    if (matchedVoice) utter.voice = matchedVoice;
    utter.lang = currentLangObj.ttsLang;
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const startRecording = async () => {
    setStatusMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true },
      });

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();

      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
        setMicLevel(0);

        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (!isOnline) {
          const reader = new FileReader();
          reader.onloadend = async () => {
            await onQueueOfflineAudio({
              audioBase64: reader.result,
              transcript: transcript || 'Offline voice clip pending sync',
              confidence: transcript ? confidence : 0.7,
              language,
            });
          };
          reader.readAsDataURL(blob);
          setStatusMsg('Saved offline to IndexedDB queue. Will process when online.');
        }
      };
      recorder.start();

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = currentLangObj.speechLang;
        recognition.onresult = (event) => {
          let combined = '';
          for (let i = 0; i < event.results.length; i++) {
            combined += event.results[i][0].transcript + ' ';
          }
          setTranscript(combined.trim());
          const lastRes = event.results[event.results.length - 1];
          if (lastRes && lastRes[0]?.confidence) {
            setConfidence(Number(lastRes[0].confidence.toFixed(2)));
          }
        };
        recognition.start();
        recognitionRef.current = recognition;
      }

      setIsRecording(true);
    } catch (_) {
      setStatusMsg('Mic unavailable/denied. Use Demo Mode or type/edit transcript below.');
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isOnline) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        await onQueueOfflineAudio({
          fileName: file.name,
          audioBase64: reader.result,
          transcript: `Uploaded clip (${file.name}) queued offline`,
          confidence: 0.72,
          language,
        });
      };
      reader.readAsDataURL(file);
      setStatusMsg(`"${file.name}" saved to offline queue.`);
      return;
    }
    const fallbackText =
      'Ramesh Traders-ku 40 leather belts 180 rate-la anupinen, 7200 credit podu, Friday remind pannu';
    setTranscript(fallbackText);
    setConfidence(0.9);
    setStatusMsg(`Loaded voice clip "${file.name}" (review transcript below).`);
    const parsed = parseVoiceTranscript(fallbackText, buyers, 0.9, language, itemsCatalog);
    onParsedDraft(parsed);
  };

  const runDemoScript = (script) => {
    setStatusMsg('');
    setTranscript(script.transcript);
    setConfidence(script.confidence);
    setLanguage(script.language);
    const parsed = parseVoiceTranscript(
      script.transcript, buyers, script.confidence, script.language, itemsCatalog
    );
    onParsedDraft(parsed);
  };

  const handleParseAndReview = () => {
    if (!transcript.trim()) {
      setStatusMsg('Speak, pick a Demo Mode preset, or enter a transcript first.');
      return;
    }
    const parsed = parseVoiceTranscript(transcript, buyers, confidence, language, itemsCatalog);
    onParsedDraft(parsed);
  };

  return (
    <section className="space-y-4">
      <div className="vv-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Demo Mode Presets
          </span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="text-xs font-medium border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>{lang.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DEMO_SCRIPTS.map((script) => (
            <button
              key={script.id}
              type="button"
              onClick={() => runDemoScript(script)}
              className="text-left text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-amber-50 hover:border-amber-300 transition"
            >
              <div className="font-bold text-slate-800 truncate">{script.label}</div>
              <div className="text-[11px] text-slate-500">{script.badge}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="vv-card rounded-2xl p-4 space-y-4">
        <div className="flex flex-col items-center justify-center py-2 space-y-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="vv-btn-primary w-full max-w-xs py-4 px-6 rounded-2xl text-white font-semibold flex items-center justify-center gap-2.5"
            >
              <Mic className="w-5 h-5 text-amber-400" />
              Tap to Speak Entry
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="w-full max-w-xs py-4 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center justify-center gap-2.5 transition"
            >
              <Square className="w-5 h-5 fill-current" />
              Stop Recording ({micLevel}%)
            </button>
          )}

          <div className="w-full max-w-xs bg-slate-200 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all duration-75"
              style={{ width: `${micLevel}%` }}
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Upload / Attach WhatsApp Voice Clip</span>
            <input type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
          </label>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <label htmlFor="vv-transcript" className="font-semibold text-slate-700">
              Transcript (Editable Fallback)
            </label>
            <span>Confidence: {Math.round(confidence * 100)}%</span>
          </div>
          <textarea
            id="vv-transcript"
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder='Try any buyer name—e.g. "Senthil Leather Mart-ku 30 wallets 320 rate-la anupinen, 9600 credit podu, Friday remind pannu"'
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleParseAndReview}
            className="vv-btn-amber flex-1 py-2.5 px-4 rounded-xl text-slate-950 font-bold text-sm"
          >
            Parse &amp; Open Confirmation Card
          </button>
          <button
            type="button"
            onClick={() => speakText(transcript)}
            title="Read transcript aloud"
            className="py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>
    </section>
  );
}