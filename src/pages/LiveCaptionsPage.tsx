import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Mic,
  MicOff,
  Trash2,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { countWords, downloadTextFile } from '../lib/speech';
import { CopyButton, SpeakButton } from '../components/ActionButtons';

interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
}

const CAPTION_LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'es-ES', label: 'Spanish (Español)' },
  { code: 'fr-FR', label: 'French (Français)' },
  { code: 'de-DE', label: 'German (Deutsch)' },
];

type CaptionSize = 'normal' | 'large' | 'xlarge';

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was denied. Allow microphone permission in your browser site settings and try again.';
    case 'no-speech':
      return 'No speech was detected. Check your microphone input level and speak clearly.';
    case 'audio-capture':
      return 'No microphone was found on this device. Connect a microphone and try again.';
    case 'network':
      return 'Speech recognition requires a stable internet connection in this browser.';
    default:
      return `Live captioning stopped unexpectedly (${code}). You can restart recording at any time.`;
  }
}

export function LiveCaptionsPage() {
  const { capabilities, announce, logActivity, t } = useAccessibility();
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [statusLabel, setStatusLabel] = useState<'Idle' | 'Requesting microphone' | 'Listening' | 'Stopped'>('Idle');
  const [language, setLanguage] = useState('en-US');
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [captionSize, setCaptionSize] = useState<CaptionSize>('large');
  const [errorMessage, setErrorMessage] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const activeRef = useRef(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const fullTranscript = useMemo(() => {
    const finalized = segments
      .map((s) => (showTimestamps ? `[${s.timestamp}] ${s.text}` : s.text))
      .join('\n');
    if (interimText.trim()) {
      return finalized ? `${finalized}\n${interimText.trim()}` : interimText.trim();
    }
    return finalized;
  }, [segments, interimText, showTimestamps]);

  const plainTextOnly = useMemo(
    () => segments.map((s) => s.text).join(' ').trim(),
    [segments]
  );

  const lastSegmentText = segments.length > 0 ? segments[segments.length - 1].text : '';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [segments, interimText]);

  const stopListening = useCallback(() => {
    activeRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Already stopped.
      }
    }
    setIsListening(false);
    setInterimText('');
    setStatusLabel('Stopped');
    announce('Live captions stopped.');
  }, [announce]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore teardown errors.
        }
      }
    };
  }, []);

  const startListening = useCallback(async () => {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setErrorMessage(
        'Speech recognition is not supported in this browser. Try Chrome, Edge, or Safari for live captions.'
      );
      return;
    }

    setErrorMessage('');
    setStatusLabel('Requesting microphone');

    // Explicitly request microphone permission first for clear error feedback.
    if (capabilities.mediaDevices) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMessage(mapRecognitionError('not-allowed'));
        } else if (name === 'NotFoundError') {
          setErrorMessage(mapRecognitionError('audio-capture'));
        } else {
          setErrorMessage('Could not access the microphone. Check your browser permissions.');
        }
        setStatusLabel('Stopped');
        return;
      }
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onstart = () => {
      activeRef.current = true;
      setIsListening(true);
      setStatusLabel('Listening');
      announce('Live captions started. Listening to microphone.');
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = '';
      const newFinals: TranscriptSegment[] = [];

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript?.trim() || '';
        if (!transcript) continue;
        if (result.isFinal) {
          newFinals.push({
            id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            text: transcript,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          });
        } else {
          interim += `${transcript} `;
        }
      }

      if (newFinals.length > 0) {
        setSegments((prev) => {
          const updated = [...prev, ...newFinals];
          if (prev.length === 0) {
            logActivity({
              tool: 'captions',
              title: 'Live caption session',
              preview: newFinals[0].text.slice(0, 96),
              route: '/captions',
            });
          }
          return updated;
        });
      }
      setInterimText(interim.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'aborted') return;
      if (event.error === 'no-speech' && activeRef.current) {
        return;
      }
      setErrorMessage(mapRecognitionError(event.error));
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture') {
        activeRef.current = false;
        setIsListening(false);
        setStatusLabel('Stopped');
      }
    };

    recognition.onend = () => {
      if (activeRef.current) {
        try {
          recognition.start();
        } catch {
          activeRef.current = false;
          setIsListening(false);
          setStatusLabel('Stopped');
        }
      } else {
        setIsListening(false);
        setInterimText('');
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setErrorMessage('Could not start speech recognition. Please try again.');
      setStatusLabel('Stopped');
    }
  }, [capabilities.mediaDevices, language, announce, logActivity]);

  const handleClear = () => {
    setSegments([]);
    setInterimText('');
    setErrorMessage('');
    announce('Transcript cleared.');
  };

  const sizeClasses: Record<CaptionSize, string> = {
    normal: 'text-base leading-relaxed',
    large: 'text-xl sm:text-2xl leading-relaxed',
    xlarge: 'text-2xl sm:text-3xl leading-snug',
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Browser SpeechRecognition API · Compatibility varies by browser
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Live Captions
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Turn spoken conversations, lectures, or meetings into large, readable live captions in real time. Copy or save the complete transcript whenever you finish.
        </p>
      </div>

      {!capabilities.speechRecognition && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm space-y-1">
            <p className="font-semibold">Live SpeechRecognition is not available in this browser</p>
            <p>
              Firefox and some embedded browsers do not implement the Web Speech Recognition API. For live captions, please use Google Chrome, Microsoft Edge, or Safari.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-100 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{errorMessage}</p>
        </div>
      )}

      {/* Controls Toolbar */}
      <div
        data-surface="panel"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          {!isListening ? (
            <button
              type="button"
              onClick={() => void startListening()}
              disabled={!capabilities.speechRecognition}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Start captions</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopListening}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-700 text-white hover:bg-red-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Stop captions</span>
            </button>
          )}

          <div className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2" aria-live="polite">
            <span className="font-medium">Status:</span>
            <span>{statusLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="caption-lang" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Language
            </label>
            <select
              id="caption-lang"
              value={language}
              disabled={isListening}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
            >
              {CAPTION_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="Caption text size">
            {(['normal', 'large', 'xlarge'] as CaptionSize[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setCaptionSize(size)}
                aria-pressed={captionSize === size}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  captionSize === size
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {size === 'normal' ? 'Standard' : size === 'large' ? 'Large' : 'XL'}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showTimestamps}
              onChange={(e) => setShowTimestamps(e.target.checked)}
              className="rounded accent-blue-700 w-4 h-4"
            />
            <span>Timestamps</span>
          </label>
        </div>
      </div>

      {/* Live Caption Stage */}
      <section
        aria-label="Live caption transcript"
        data-surface="panel"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{segments.length} lines</span>
            <span aria-hidden="true">·</span>
            <span>{countWords(plainTextOnly)} words</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SpeakButton text={lastSegmentText} label="Speak last line" disabled={!lastSegmentText} />
            <CopyButton text={fullTranscript} label={t.common.copy} />
            <button
              type="button"
              onClick={() => downloadTextFile('accessify-captions.txt', fullTranscript)}
              disabled={!fullTranscript.trim()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!fullTranscript.trim()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.common.clear}</span>
            </button>
          </div>
        </div>

        <div
          className="min-h-[320px] max-h-[540px] overflow-y-auto p-6 sm:p-8 space-y-4"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {segments.length === 0 && !interimText ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center space-y-3 max-w-md mx-auto">
              <Mic className="w-8 h-8 text-slate-400" aria-hidden="true" />
              <p className="font-medium text-slate-900 dark:text-white">
                {isListening ? 'Listening — start speaking clearly' : 'Ready to caption live speech'}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Select Start captions above and allow microphone access. Spoken phrases appear here as large, readable lines.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {segments.map((segment) => (
                <p key={segment.id} className={`${sizeClasses[captionSize]} text-slate-900 dark:text-slate-50`}>
                  {showTimestamps && (
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 mr-3 align-middle tabular-nums">
                      {segment.timestamp}
                    </span>
                  )}
                  <span>{segment.text}</span>
                </p>
              ))}
              {interimText && (
                <p className={`${sizeClasses[captionSize]} text-slate-500 dark:text-slate-400 italic`}>
                  {interimText}
                </p>
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </section>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl">
        Note on browser limitations: Chrome and Edge process Web Speech Recognition using their browser vendor’s cloud speech service, which requires an internet connection. ACCESSIFY AI itself does not store, upload, or log your microphone audio.
      </p>
    </div>
  );
}
