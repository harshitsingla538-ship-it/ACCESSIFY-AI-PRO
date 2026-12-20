import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Download,
  FileUp,
  ListChecks,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { READ_SAMPLES } from '../lib/samples';
import {
  countWords,
  downloadTextFile,
  estimateReadingMinutes,
  splitIntoSentences,
} from '../lib/speech';
import { readTextDocumentFile, TEXT_FILE_ACCEPT } from '../lib/apiClient';
import { CopyButton } from '../components/ActionButtons';
import { DictateButton } from '../components/DictateButton';

type PlaybackState = 'idle' | 'playing' | 'paused';
type ReaderSize = 'normal' | 'large' | 'xlarge';

export function ReadAnythingPage() {
  const { capabilities, announce, logActivity, consumePendingText, sendTextToTool, t } =
    useAccessibility();
  const [text, setText] = useState(READ_SAMPLES[0].text);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [rate, setRate] = useState<number>(1);
  const [pitch, setPitch] = useState<number>(1);
  const [readerSize, setReaderSize] = useState<ReaderSize>('normal');
  const [readerFocusMode, setReaderFocusMode] = useState<boolean>(false);
  const [playback, setPlayback] = useState<PlaybackState>('idle');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [fileInfo, setFileInfo] = useState<string>('');

  const sessionRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasAutoSelectedVoiceRef = useRef(false);

  const sentences = useMemo(() => splitIntoSentences(text), [text]);
  const wordCount = useMemo(() => countWords(text), [text]);
  const progressPercent =
    sentences.length > 0 ? Math.round(((Math.min(activeIndex + 1, sentences.length)) / sentences.length) * 100) : 0;

  // Consume text sent from another tool (e.g., Image Understanding OCR or Key Reading).
  useEffect(() => {
    const incoming = consumePendingText('/read');
    if (incoming) {
      setText(incoming);
      setActiveIndex(0);
      setFileInfo('Loaded from previous tool');
      setErrorMessage('');
    }
  }, [consumePendingText]);

  // Load installed browser voices without cancelling active playback on voice change.
  useEffect(() => {
    if (!capabilities.speechSynthesis) return;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !hasAutoSelectedVoiceRef.current) {
        const preferred =
          list.find((v) => v.default) ||
          list.find((v) => v.lang.toLowerCase().startsWith('en')) ||
          list[0];
        if (preferred) {
          hasAutoSelectedVoiceRef.current = true;
          setSelectedVoiceUri(preferred.voiceURI);
        }
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, [capabilities.speechSynthesis]);

  // Clean up speech synthesis only when leaving the page.
  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const availableLanguages = useMemo(() => {
    const langs = Array.from(new Set(voices.map((v) => v.lang.split('-')[0].toUpperCase())));
    return langs.sort();
  }, [voices]);

  const filteredVoices = useMemo(() => {
    if (languageFilter === 'all') return voices;
    return voices.filter((v) => v.lang.split('-')[0].toUpperCase() === languageFilter);
  }, [voices, languageFilter]);

  const stopSpeech = useCallback(() => {
    sessionRef.current += 1;
    if (capabilities.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setPlayback('idle');
  }, [capabilities.speechSynthesis]);

  const speakFromIndex = useCallback(
    (startIndex: number) => {
      if (!capabilities.speechSynthesis) {
        setErrorMessage('Speech synthesis is not supported in this browser.');
        return;
      }

      const list = splitIntoSentences(text);
      if (list.length === 0) {
        setErrorMessage('Enter or paste some text before starting playback.');
        return;
      }

      setErrorMessage('');
      sessionRef.current += 1;
      const currentSession = sessionRef.current;
      window.speechSynthesis.cancel();

      const clampedStart = Math.max(0, Math.min(startIndex, list.length - 1));
      setActiveIndex(clampedStart);
      setPlayback('playing');

      if (clampedStart === 0) {
        logActivity({
          tool: 'read',
          title: 'Read aloud session',
          preview: list[0].slice(0, 96),
          route: '/read',
        });
      }

      const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceUri);

      const queueSentence = (index: number) => {
        if (sessionRef.current !== currentSession) return;
        if (index >= list.length) {
          setPlayback('idle');
          announce('Finished reading text.');
          return;
        }

        setActiveIndex(index);
        const utterance = new SpeechSynthesisUtterance(list[index]);
        utterance.rate = rate;
        utterance.pitch = pitch;
        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
        }

        utterance.onend = () => {
          if (sessionRef.current !== currentSession) return;
          queueSentence(index + 1);
        };

        utterance.onerror = (event) => {
          if (sessionRef.current !== currentSession) return;
          if (event.error === 'interrupted' || event.error === 'canceled') return;
          setPlayback('idle');
          setErrorMessage(
            `Speech playback stopped (${event.error}). Try selecting a different browser voice.`
          );
        };

        window.speechSynthesis.speak(utterance);
      };

      queueSentence(clampedStart);
      announce(`Reading sentence ${clampedStart + 1} of ${list.length}.`);
    },
    [capabilities.speechSynthesis, text, voices, selectedVoiceUri, rate, pitch, announce, logActivity]
  );

  const handlePauseResume = () => {
    if (!capabilities.speechSynthesis) return;
    if (playback === 'playing') {
      window.speechSynthesis.pause();
      setPlayback('paused');
      announce('Speech paused.');
    } else if (playback === 'paused') {
      window.speechSynthesis.resume();
      setPlayback('playing');
      announce('Speech resumed.');
    }
  };

  const handlePrevSentence = () => {
    const nextIdx = Math.max(0, activeIndex - 1);
    setActiveIndex(nextIdx);
    if (playback !== 'idle') {
      speakFromIndex(nextIdx);
    }
  };

  const handleNextSentence = () => {
    const nextIdx = Math.min(Math.max(0, sentences.length - 1), activeIndex + 1);
    setActiveIndex(nextIdx);
    if (playback !== 'idle') {
      speakFromIndex(nextIdx);
    }
  };

  const handleTextChange = (nextText: string, sourceLabel = '') => {
    if (playback !== 'idle') {
      stopSpeech();
    }
    setText(nextText);
    setActiveIndex(0);
    setErrorMessage('');
    setFileInfo(sourceLabel);
  };

  const handleFileUpload = async (file: File) => {
    const res = await readTextDocumentFile(file);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    handleTextChange(res.text, `Loaded ${res.name}`);
    announce(`Loaded file ${res.name}.`);
  };

  const readerSizeClasses: Record<ReaderSize, string> = {
    normal: 'text-sm sm:text-base leading-relaxed',
    large: 'text-base sm:text-lg leading-relaxed',
    xlarge: 'text-lg sm:text-xl leading-loose',
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Browser-native tool · Runs privately on your device
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Read Anything
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Read pasted text or uploaded documents cleanly, adjust reading size and speed, dictate text aloud, and jump to any sentence using your browser’s built-in speech engine.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReaderFocusMode((prev) => !prev)}
          aria-pressed={readerFocusMode}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          {readerFocusMode ? 'Show editor' : 'Reader view'}
        </button>
      </div>

      {!capabilities.speechSynthesis && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm space-y-1">
            <p className="font-semibold">Text-to-speech is not supported in this browser</p>
            <p>
              Reader view and file text extraction still work normally. Open ACCESSIFY AI in a recent version of Chrome, Edge, Safari, or Firefox to use SpeechSynthesis playback.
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input & Sentence Navigator */}
        <section aria-label="Text input and sentence navigation" className="lg:col-span-8 space-y-6">
          {!readerFocusMode && (
            <div
              data-surface="panel"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="tts-input"
                    className="text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    Text to read
                  </label>
                  {fileInfo && (
                    <span className="text-xs text-blue-700 dark:text-blue-400">{fileInfo}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={TEXT_FILE_ACCEPT}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upload .txt / .md</span>
                  </button>
                  <DictateButton
                    onTranscript={(spoken) =>
                      handleTextChange(text.trim() ? `${text.trim()} ${spoken}` : spoken, 'Added by voice')
                    }
                    onError={setErrorMessage}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Samples:</span>
                {READ_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleTextChange(sample.text, sample.label)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <textarea
                id="tts-input"
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                rows={7}
                placeholder="Paste an article, study notes, email, or announcement here..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] p-4 text-base text-slate-900 dark:text-slate-100 leading-relaxed placeholder:text-slate-400 resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <div className="flex items-center gap-2">
                  <span>{wordCount} words</span>
                  <span aria-hidden="true">·</span>
                  <span>{sentences.length} sentences</span>
                  <span aria-hidden="true">·</span>
                  <span>{estimateReadingMinutes(wordCount)} read</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sendTextToTool('/simplify', text)}
                    disabled={!text.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Simplify</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendTextToTool('/key-reading', text)}
                    disabled={!text.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Key points</span>
                  </button>
                  <CopyButton text={text} label={t.common.copy} />
                  <button
                    type="button"
                    onClick={() => downloadTextFile('accessify-reading.txt', text)}
                    disabled={!text.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTextChange('')}
                    disabled={!text}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.common.clear}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Sentence Navigation / Reader View */}
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {readerFocusMode ? 'Focused reader view' : 'Sentence navigator'}
                </h2>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {sentences.length > 0
                    ? `Sentence ${Math.min(activeIndex + 1, sentences.length)} of ${sentences.length} · ${progressPercent}%`
                    : '0 sentences'}
                </p>
              </div>

              <div
                className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
                role="group"
                aria-label="Reader text size"
              >
                {(['normal', 'large', 'xlarge'] as ReaderSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setReaderSize(size)}
                    aria-pressed={readerSize === size}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      readerSize === size
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {size === 'normal' ? 'Standard' : size === 'large' ? 'Large' : 'XL'}
                  </button>
                ))}
              </div>
            </div>

            {sentences.length > 0 && (
              <div
                className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Reading progress"
              >
                <div
                  className="h-full bg-blue-700 dark:bg-blue-500 transition-transform origin-left"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
            )}

            {sentences.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                Enter text or upload a .txt / .md file above to read sentence by sentence.
              </p>
            ) : (
              <ol className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1" aria-label="Sentences in passage">
                {sentences.map((sentence, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li key={`${idx}-${sentence.slice(0, 16)}`}>
                      <button
                        type="button"
                        onClick={() => speakFromIndex(idx)}
                        aria-current={isActive ? 'step' : undefined}
                        className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
                          readerSizeClasses[readerSize]
                        } ${
                          isActive
                            ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40 text-slate-900 dark:text-white font-medium'
                            : 'border-slate-200 dark:border-slate-800 bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{sentence}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>

        {/* Right: Playback & Voice Controls */}
        <aside aria-label="Speech playback controls" className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Playback controls
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                {playback === 'idle' ? 'Ready' : playback}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {playback === 'idle' ? (
                <button
                  type="button"
                  onClick={() => speakFromIndex(activeIndex)}
                  disabled={!capabilities.speechSynthesis || sentences.length === 0}
                  className="col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Play from sentence {sentences.length ? Math.min(activeIndex + 1, sentences.length) : 1}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePauseResume}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
                  >
                    {playback === 'playing' ? (
                      <>
                        <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Resume</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={stopSpeech}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handlePrevSentence}
                disabled={sentences.length === 0 || activeIndex === 0}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 cursor-pointer"
              >
                <SkipBack className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={handleNextSentence}
                disabled={sentences.length === 0 || activeIndex >= sentences.length - 1}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 cursor-pointer"
              >
                <span>Next</span>
                <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="tts-rate" className="font-medium text-slate-800 dark:text-slate-200">
                    Reading speed
                  </label>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    {rate.toFixed(1)}×
                  </span>
                </div>
                <input
                  id="tts-rate"
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>0.5× Slower</span>
                  <span>1.0× Normal</span>
                  <span>2.0× Faster</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="tts-pitch" className="font-medium text-slate-800 dark:text-slate-200">
                    Voice pitch
                  </label>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    {pitch.toFixed(1)}
                  </span>
                </div>
                <input
                  id="tts-pitch"
                  type="range"
                  min="0.5"
                  max="1.5"
                  step="0.1"
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="w-full accent-blue-700 dark:accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="tts-lang-filter"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Filter voices by language
                </label>
                <select
                  id="tts-lang-filter"
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="all">All installed languages ({voices.length})</option>
                  {availableLanguages.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="tts-voice"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Browser voice
                </label>
                <select
                  id="tts-voice"
                  value={selectedVoiceUri}
                  onChange={(e) => setSelectedVoiceUri(e.target.value)}
                  disabled={filteredVoices.length === 0}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-50"
                >
                  {filteredVoices.length === 0 ? (
                    <option value="">Default system voice</option>
                  ) : (
                    filteredVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200 dark:border-slate-800">
              Available voices depend on your browser and operating system. Text never leaves your device.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
