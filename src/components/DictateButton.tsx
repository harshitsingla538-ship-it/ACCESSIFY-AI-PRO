import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

interface DictateButtonProps {
  onTranscript: (spokenText: string) => void;
  onError?: (message: string) => void;
  language?: string;
  label?: string;
  className?: string;
}

interface SpeechRecognitionAlt {
  transcript: string;
}

interface SpeechRecognitionRes {
  isFinal: boolean;
  0: SpeechRecognitionAlt;
}

interface SpeechRecognitionEvt {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionRes>;
}

interface SpeechRecognitionErr {
  error: string;
}

interface DictationInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvt) => void) | null;
  onerror: ((event: SpeechRecognitionErr) => void) | null;
}

function mapLangToBcp47(code: string): string {
  switch (code) {
    case 'hi':
      return 'hi-IN';
    case 'es':
      return 'es-ES';
    case 'fr':
      return 'fr-FR';
    case 'de':
      return 'de-DE';
    default:
      return 'en-US';
  }
}

export function DictateButton({
  onTranscript,
  onError,
  language = 'en',
  label = 'Dictate',
  className = '',
}: DictateButtonProps) {
  const { capabilities, announce } = useAccessibility();
  const [listening, setListening] = useState(false);
  const instanceRef = useRef<DictationInstance | null>(null);

  useEffect(() => {
    return () => {
      try {
        instanceRef.current?.abort();
      } catch {
        // Ignore teardown errors.
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      instanceRef.current?.stop();
    } catch {
      // Ignore already stopped.
    }
    setListening(false);
    announce('Voice dictation stopped.');
  }, [announce]);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => DictationInstance;
      webkitSpeechRecognition?: new () => DictationInstance;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      onError?.('Voice dictation is unavailable in this browser. Try Chrome, Edge, or Safari.');
      return;
    }

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = mapLangToBcp47(language);

    rec.onstart = () => {
      setListening(true);
      announce('Voice dictation started. Speak to append text.');
    };

    rec.onresult = (event: SpeechRecognitionEvt) => {
      const finals: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res.isFinal) {
          const piece = res[0]?.transcript?.trim();
          if (piece) finals.push(piece);
        }
      }
      if (finals.length > 0) {
        onTranscript(finals.join(' '));
      }
    };

    rec.onerror = (event: SpeechRecognitionErr) => {
      if (event.error === 'aborted') return;
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        onError?.('Microphone permission denied. Allow microphone access in browser settings to dictate text.');
      } else if (event.error === 'no-speech') {
        onError?.('No speech detected during dictation.');
      } else {
        onError?.(`Voice dictation stopped (${event.error}).`);
      }
    };

    rec.onend = () => {
      setListening(false);
    };

    instanceRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
      onError?.('Could not start voice dictation. Please try again.');
    }
  }, [listening, language, onTranscript, onError, stop, announce]);

  if (!capabilities.speechRecognition) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? 'Stop voice dictation' : label}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        listening
          ? 'border-red-600 bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200 dark:border-red-500'
          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
      } ${className}`}
    >
      {listening ? <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{listening ? 'Stop dictating' : label}</span>
    </button>
  );
}
