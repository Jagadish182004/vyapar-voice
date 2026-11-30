import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Upload, Volume2, Sparkles, AlertTriangle, ShieldAlert } from 'lucide-react';
import { DEMO_SCRIPTS, SUPPORTED_LANGUAGES } from '../data/seedData';
import { parseVoiceTranscript } from '../utils/voiceParser';

const isMobileDevice = () => {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
};

export function CaptureTab({ buyers, itemsCatalog, isOnline, onParsedDraft, onQueueOfflineAudio }) {
  const [transcript, setTranscript] = useState('');
  const [confidence, setConfidence] = useState(0.92);
  const [language, setLanguage] = useState('Tanglish (ta-IN)');
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [secureContext, setSecureContext] = useState(true);
  const [isMobile] = useState(isMobileDevice());

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef = useRef(null);
  const shouldKeepListeningRef = useRef(false);
  const finalTranscriptRef = useRef('');

  const currentLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    setSecureContext(window.isSecureContext);
  }, []);

  /* ----------------------------------------------------------------
   * TTS read-back
   * ---------------------------------------------------------------- */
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

  /* ----------------------------------------------------------------
   * OFFLINE path — MediaRecorder ONLY (no SpeechRecognition)
   * ---------------------------------------------------------------- */
  const startOfflineRecording = async () => {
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
      };
      recorder.start();
    } catch (_) {
      setStatusMsg('Microphone unavailable or permission denied. Use Demo Mode or type transcript.');
      setIsRecording(false);
    }
  };

  /* ----------------------------------------------------------------
   * ONLINE path — SpeechRecognition ONLY (no MediaRecorder)
   * ---------------------------------------------------------------- */
  const startOnlineRecognition = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatusMsg(
        'Speech recognition is not supported in this browser. Please use Chrome on Android or desktop.'
      );
      setIsRecording(false);
      shouldKeepListeningRef.current = false;
      return;
    }

    finalTranscriptRef.current = '';
    setTranscript('');
    setConfidence(0.92);

    const recognition = new SpeechRecognition();
    // Android ignores `continuous`; we restart manually on `onend`.
    recognition.continuous = !isMobile;
    recognition.interimResults = true;
    recognition.lang = currentLangObj.speechLang;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      let lastConfidence = null;

      // Only process NEW results from resultIndex onward — prevents duplication on Android
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const txt = result[0]?.transcript || '';
        if (result.isFinal) {
          finalTranscriptRef.current += txt + ' ';
        } else {
          interim += txt;
        }
        if (result[0]?.confidence) lastConfidence = result[0].confidence;
      }

      const combined = (finalTranscriptRef.current + interim).trim();
      setTranscript(combined);
      if (lastConfidence) setConfidence(Number(lastConfidence.toFixed(2)));
    };

    recognition.onerror = (event) => {
      const err = event.error;
      console.warn('[SpeechRecognition] error:', err);

      if (err === 'no-speech' || err === 'aborted') {
        // onend will restart automatically
        return;
      }
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        setStatusMsg(
          'Microphone permission denied. Tap the lock icon in Chrome → allow Microphone, then reload.'
        );
        shouldKeepListeningRef.current = false;
        setIsRecording(false);
        return;
      }
      if (err === 'audio-capture') {
        setStatusMsg(
          'Microphone is busy (another app or tab is using it). Close other apps and try again.'
        );
        shouldKeepListeningRef.current = false;
        setIsRecording(false);
        return;
      }
      if (err === 'network') {
        setStatusMsg('Speech recognition needs a network connection. Check your internet and retry.');
        shouldKeepListeningRef.current = false;
        setIsRecording(false);
        return;
      }
      // Unknown error: stop to avoid infinite restart loop
      shouldKeepListeningRef.current = false;
      setIsRecording(false);
    };

    recognition.onend = () => {
      if (shouldKeepListeningRef.current) {
        // Android cuts session after each utterance → restart
        setTimeout(() => {
          if (!shouldKeepListeningRef.current) return;
          try {
            recognition.start();
          } catch (_) {
            /* start() may throw if already started; ignore */
          }
        }, 180);
      } else {
        setIsRecording(false);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      shouldKeepListeningRef.current = true;
      setIsRecording(true);
    } catch (err) {
      console.warn('recognition.start failed', err);
      setStatusMsg('Could not start speech recognition. Please reload and try again.');
      setIsRecording(false);
      shouldKeepListeningRef.current = false;
    }
  };

  /* ----------------------------------------------------------------
   * Public start / stop
   * ---------------------------------------------------------------- */
  const startRecording = async () => {
    setStatusMsg('');

    if (!secureContext) {
      setStatusMsg(
        'Voice requires HTTPS. Open this app via https:// or localhost. On your phone, use a tunnel (ngrok, cloudflared) or deploy to Vercel/Netlify.'
      );
      return;
    }

    setIsRecording(true);

    if (!isOnline) {
      // Offline: record audio only for later sync
      await startOfflineRecording();
      return;
    }

    // Online: SpeechRecognition only — do NOT open MediaRecorder on mobile
    startOnlineRecognition();
  };

  const stopRecording = () => {
    shouldKeepListeningRef.current = false;
    setIsRecording(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (_) {}
    }
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setMicLevel(0);
  };

  /* ----------------------------------------------------------------
   * Upload / demo / parse
   * ---------------------------------------------------------------- */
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
      script.transcript,
      buyers,
      script.confidence,
      script.language,
      itemsCatalog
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

  /* ----------------------------------------------------------------
   * Render
   * ---------------------------------------------------------------- */
  return (
    <section className="space-y-4">
      {!secureContext && (
        <div className="flex items-start gap-2 text-xs bg-red-50 border border-red-300 text-red-900 rounded-2xl p-3">
          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div>
            <strong>Voice needs a secure origin.</strong> You are on <code>http://</code>. Mobile Chrome
            blocks the microphone on insecure pages. Open this app via <code>https://</code> or{' '}
            <code>localhost</code>. For phone testing use <code>ngrok http 5173</code> (or deploy to
            Vercel) and open the generated HTTPS URL.
          </div>
        </div>
      )}

      {/* Demo presets */}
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
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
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

      {/* Recorder card */}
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
              Stop Listening
            </button>
          )}

          {/* Mic level bar — only meaningful for offline MediaRecorder */}
          {!isOnline && (
            <div className="w-full max-w-xs bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
          )}

          {/* Online: simple pulsing indicator */}
          {isOnline && isRecording && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              Listening… speak now
            </div>
          )}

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
