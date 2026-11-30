import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Sparkles, WifiOff, Send } from 'lucide-react';
import { parseVoiceTranscript } from '../utils/voiceParser';
import { DEMO_SCENARIOS, SUPPORTED_LANGUAGES } from '../data/seedData';

function isMobileBrowser() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function CaptureTab({
  buyers,
  itemsCatalog,
  isOnline,
  onParsedDraft,
  onQueueOfflineAudio,
}) {
  const [selectedLang, setSelectedLang] = useState(SUPPORTED_LANGUAGES[0]);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const finalTranscriptRef = useRef('');
  const hasSubmittedDraftRef = useRef(false);

  const commitDraft = (text, confidence = 0.92) => {
    const cleaned = String(text || '').trim();
    if (!cleaned || hasSubmittedDraftRef.current) return;
    hasSubmittedDraftRef.current = true;
    setErrorMsg('');
    const parsed = parseVoiceTranscript(
      cleaned,
      buyers,
      confidence,
      selectedLang.label,
      itemsCatalog
    );
    onParsedDraft(parsed);
  };

  const stopAllCapture = () => {
    setIsListening(false);
    try {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    } catch (_) {}

    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch (_) {}
  };

  useEffect(() => {
    return () => {
      stopAllCapture();
    };
  }, []);

  const startOfflineAudioRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Audio recording is not supported on this browser. Type your entry below.');
      setIsListening(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        await onQueueOfflineAudio({
          id: `aud-${Date.now()}`,
          createdAt: new Date().toISOString(),
          language: selectedLang.label,
          sizeBytes: blob.size,
          status: 'queued_offline',
        });
        setStatusMsg('Offline mode: voice note saved to IndexedDB queue for sync.');
      };

      recorder.start();
      setIsListening(true);
      setStatusMsg('Recording offline voice note... Tap Stop when done.');
    } catch (_) {
      setErrorMsg('Microphone permission denied. Allow mic in Chrome site settings or type below.');
      setIsListening(false);
    }
  };

  const startMobileOrWebSpeech = async () => {
    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      setErrorMsg(
        'Voice recognition is unavailable in this browser. Use Chrome or type your entry below.'
      );
      return;
    }

    // Prompt microphone permission explicitly on mobile Chrome first
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStream.getTracks().forEach((track) => track.stop());
      } catch (permErr) {
        setErrorMsg(
          'Microphone permission blocked. Tap the lock/tune icon in Chrome address bar and allow Microphone.'
        );
        return;
      }
    }

    stopAllCapture();
    finalTranscriptRef.current = '';
    hasSubmittedDraftRef.current = false;
    setErrorMsg('');
    setTranscript('');

    const mobile = isMobileBrowser();
    const recognition = new SpeechRecognition();
    recognition.lang = selectedLang.code || 'en-IN';
    // Mobile Chrome is far more reliable with continuous = false
    recognition.continuous = !mobile;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setStatusMsg(`Listening (${selectedLang.label})... Speak buyer, item, qty, rate & due date.`);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = finalTranscriptRef.current;

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const piece = res[0]?.transcript || '';
        if (res.isFinal) {
          finalText = `${finalText} ${piece}`.trim();
          finalTranscriptRef.current = finalText;
        } else {
          interim = `${interim} ${piece}`.trim();
        }
      }

      const combined = `${finalText} ${interim}`.trim();
      setTranscript(combined);

      const lastResult = event.results[event.results.length - 1];
      if (lastResult?.isFinal && combined) {
        const conf = lastResult[0]?.confidence || 0.9;
        setIsListening(false);
        setStatusMsg('Voice captured — review details in the Confirmation Card below.');
        commitDraft(combined, conf);
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || 'unknown';
      setIsListening(false);

      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setErrorMsg('Microphone permission denied. Allow mic access in Chrome and try again.');
      } else if (code === 'no-speech') {
        setErrorMsg('No speech detected. Speak clearly closer to the mic or type below.');
      } else if (code === 'network') {
        setErrorMsg('Speech service network issue on mobile. Type/paste your transcript below.');
      } else {
        setErrorMsg(`Voice error (${code}). You can type or paste your entry below.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const currentText = (finalTranscriptRef.current || transcript).trim();
      if (currentText && !hasSubmittedDraftRef.current) {
        setStatusMsg('Voice finished — opening Confirmation Card.');
        commitDraft(currentText, 0.88);
      } else if (!hasSubmittedDraftRef.current) {
        setStatusMsg('');
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (startErr) {
      setErrorMsg('Could not start microphone. Type your entry below or test a demo preset.');
      setIsListening(false);
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      const textToParse = (finalTranscriptRef.current || transcript).trim();
      stopAllCapture();
      if (textToParse && !hasSubmittedDraftRef.current) {
        commitDraft(textToParse, 0.9);
      }
      return;
    }

    if (!isOnline) {
      startOfflineAudioRecording();
      return;
    }

    startMobileOrWebSpeech();
  };

  const handleManualParse = (e) => {
    e.preventDefault();
    if (!transcript.trim()) {
      setErrorMsg('Enter or speak a transaction line first.');
      return;
    }
    hasSubmittedDraftRef.current = false;
    commitDraft(transcript.trim(), 0.95);
  };

  const handleRunDemoScenario = (scenario) => {
    stopAllCapture();
    hasSubmittedDraftRef.current = false;
    setErrorMsg('');
    setTranscript(scenario.transcript);
    setStatusMsg(`Loaded scenario: ${scenario.title}`);
    const parsed = parseVoiceTranscript(
      scenario.transcript,
      buyers,
      scenario.confidence,
      scenario.language || selectedLang.label,
      itemsCatalog
    );
    onParsedDraft(parsed);
  };

  return (
    <section className="vv-card rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">Voice &amp; Quick Ledger Capture</h2>
          <p className="text-xs text-slate-500">
            Speak or type buyer, item, qty, rate &amp; due date—review before saving.
          </p>
        </div>
        <select
          aria-label="Voice language"
          value={selectedLang.code}
          onChange={(e) => {
            const found = SUPPORTED_LANGUAGES.find((l) => l.code === e.target.value);
            if (found) setSelectedLang(found);
          }}
          className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-white text-slate-800"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>

      {/* Big Touch-Friendly Mic Button for Mobile Chrome */}
      <button
        type="button"
        onClick={handleToggleMic}
        className={`w-full py-4 px-5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-sm transition ${
          isListening
            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
            : !isOnline
            ? 'bg-amber-600 hover:bg-amber-700 text-white'
            : 'vv-btn-primary text-white'
        }`}
      >
        {isListening ? (
          <>
            <Square className="w-4 h-4 fill-current" />
            Stop &amp; Parse Voice
          </>
        ) : !isOnline ? (
          <>
            <WifiOff className="w-4 h-4" />
            Record Offline Voice Note
          </>
        ) : (
          <>
            <Mic className="w-5 h-5 text-amber-400" />
            Tap to Speak Entry ({selectedLang.label})
          </>
        )}
      </button>

      {statusMsg && (
        <div className="text-xs bg-slate-100 text-slate-700 px-3 py-2 rounded-xl">
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div className="text-xs bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-xl">
          {errorMsg}
        </div>
      )}

      {/* Transcript / Fallback Input */}
      <form onSubmit={handleManualParse} className="space-y-2">
        <label htmlFor="vv-transcript-input" className="block text-xs font-semibold text-slate-700">
          Transcript / Quick Entry Line
        </label>
        <div className="flex gap-2">
          <input
            id="vv-transcript-input"
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder='e.g. "Ramesh Traders-ku 20 belts 360 credit due in 15 days"'
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          />
          <button
            type="submit"
            className="vv-btn-amber px-4 py-2 rounded-xl text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Parse
          </button>
        </div>
      </form>

      {/* Demo Presets */}
      {Array.isArray(DEMO_SCENARIOS) && DEMO_SCENARIOS.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Quick Test Scenarios</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_SCENARIOS.map((sc) => (
              <button
                key={sc.id || sc.title}
                type="button"
                onClick={() => handleRunDemoScenario(sc)}
                className="vv-chip text-xs px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-800 font-medium border border-slate-200"
              >
                {sc.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
