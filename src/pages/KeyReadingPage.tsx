import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Download,
  FileUp,
  ListChecks,
  Loader2,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { KEY_READING_SAMPLES } from '../lib/samples';
import { countWords, downloadTextFile, estimateReadingMinutes } from '../lib/speech';
import { postJsonWithTimeout, readTextDocumentFile, TEXT_FILE_ACCEPT } from '../lib/apiClient';
import type { KeyReadingFocus, KeyReadingResponse } from '../types/accessibility';
import { CopyButton, SpeakButton } from '../components/ActionButtons';
import { DictateButton } from '../components/DictateButton';

const FOCUS_OPTIONS: Array<{ value: KeyReadingFocus; label: string; hint: string }> = [
  { value: 'overview', label: 'Balanced outline', hint: 'Headings, facts, quotes & actions' },
  { value: 'study', label: 'Study review', hint: 'Key ideas & exact quotes to recall' },
  { value: 'actions', label: 'Actions & deadlines', hint: 'Dates, requirements & steps' },
  { value: 'structure', label: 'Document structure', hint: 'Section-by-section skimmable guide' },
];

export function KeyReadingPage() {
  const {
    health,
    healthLoading,
    announce,
    logActivity,
    settings,
    consumePendingText,
    sendTextToTool,
    t,
  } = useAccessibility();

  const [inputText, setInputText] = useState(KEY_READING_SAMPLES[0].text);
  const [focus, setFocus] = useState<KeyReadingFocus>('overview');
  const [language, setLanguage] = useState<string>(settings.language);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<KeyReadingResponse | null>(null);
  const [sourceNote, setSourceNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const incoming = consumePendingText('/key-reading');
    if (incoming) {
      setInputText(incoming);
      setResult(null);
      setErrorMessage('');
      setSourceNote('Loaded from previous tool');
    }
  }, [consumePendingText]);

  const wordCount = useMemo(() => countWords(inputText), [inputText]);

  const plainOutput = useMemo(() => {
    if (!result) return '';
    const lines = [result.title, '', result.overview, ''];

    if (result.headings.length > 0) {
      lines.push('Document sections:');
      result.headings.forEach((sec) => {
        lines.push(`• ${sec.heading}: ${sec.summary}`);
      });
      lines.push('');
    }
    if (result.keyPoints.length > 0) {
      lines.push('Key points:');
      result.keyPoints.forEach((pt) => lines.push(`- ${pt}`));
      lines.push('');
    }
    if (result.importantSentences.length > 0) {
      lines.push('Important sentences (from source):');
      result.importantSentences.forEach((s) => lines.push(`"${s}"`));
      lines.push('');
    }
    if (result.factsAndDates.length > 0) {
      lines.push('Dates, figures & thresholds:');
      result.factsAndDates.forEach((f) => lines.push(`- ${f}`));
      lines.push('');
    }
    if (result.actionItems.length > 0) {
      lines.push('Action items:');
      result.actionItems.forEach((a) => lines.push(`- ${a}`));
      lines.push('');
    }
    if (result.uncertaintyNote) {
      lines.push(`Note: ${result.uncertaintyNote}`);
    }
    return lines.join('\n').trim();
  }, [result]);

  const handleFileUpload = async (file: File) => {
    const res = await readTextDocumentFile(file);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    setInputText(res.text.slice(0, 18000));
    setSourceNote(`Loaded ${res.name}`);
    setErrorMessage('');
    setResult(null);
    announce(`Loaded file ${res.name}.`);
  };

  const handleExtract = async () => {
    if (inputText.trim().length < 30) {
      setErrorMessage('Enter at least 30 characters so headings and key points can be extracted accurately.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    const response = await postJsonWithTimeout<KeyReadingResponse>('/api/ai/key-reading', {
      text: inputText,
      focus,
      language,
    });

    setLoading(false);

    if (!response.ok) {
      setErrorMessage(response.message);
      announce(`Error: ${response.message}`);
      return;
    }

    setResult(response.data);
    announce('Key reading outline extracted.');
    logActivity({
      tool: 'key-reading',
      title: response.data.title,
      preview: response.data.overview.slice(0, 96),
      route: '/key-reading',
    });
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Source-grounded extraction ·{' '}
          {healthLoading
            ? 'Checking provider status'
            : health?.aiConfigured
              ? `Configured (${health.provider})`
              : 'Provider not configured'}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Key Reading
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Upload a document or paste long content to pull out headings, key points, exact quoted sentences, explicit dates, and action items—strictly grounded in the source text with nothing invented.
        </p>
      </div>

      {!healthLoading && health && !health.aiConfigured && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">AI extraction provider is not configured</p>
            <p>
              ACCESSIFY AI never fabricates key points. Configure{' '}
              <code className="font-mono text-xs px-1 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/60">
                GEMINI_API_KEY
              </code>{' '}
              on the server to enable grounded Key Reading extraction.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-100 flex flex-wrap items-center justify-between gap-3 text-sm"
        >
          <div className="flex items-start gap-3 flex-1 min-w-[200px]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{errorMessage}</p>
          </div>
          {inputText.trim().length >= 30 && !loading && (
            <button
              type="button"
              onClick={() => void handleExtract()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-400 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Source Document Input */}
        <section aria-label="Source document input" className="lg:col-span-5 space-y-5">
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor="key-reading-input" className="text-sm font-semibold text-slate-900 dark:text-white">
                  Source content
                </label>
                {sourceNote && (
                  <span className="text-xs text-blue-700 dark:text-blue-400">{sourceNote}</span>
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
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Upload</span>
                </button>
                <DictateButton
                  language={language}
                  onTranscript={(spoken) =>
                    setInputText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
                  }
                  onError={setErrorMessage}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {KEY_READING_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setInputText(sample.text);
                    setResult(null);
                    setErrorMessage('');
                    setSourceNote(sample.label);
                  }}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <textarea
              id="key-reading-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={10}
              maxLength={18000}
              placeholder="Paste a notice, guide, report, or upload a .txt / .md / .csv / .json file..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] p-4 text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-relaxed placeholder:text-slate-400 resize-y"
            />

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {wordCount} words · {inputText.length.toLocaleString()} / 18,000 · {estimateReadingMinutes(wordCount)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setResult(null);
                  setErrorMessage('');
                  setSourceNote('');
                }}
                disabled={!inputText}
                className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.common.clear}</span>
              </button>
            </div>

            <fieldset className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <legend className="text-sm font-semibold text-slate-900 dark:text-white">
                Extraction focus
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {FOCUS_OPTIONS.map((opt) => {
                  const active = focus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFocus(opt.value)}
                      aria-pressed={active}
                      className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {opt.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {opt.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <label htmlFor="key-lang" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Output language
              </label>
              <select
                id="key-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="es">Spanish (Español)</option>
                <option value="fr">French (Français)</option>
                <option value="de">German (Deutsch)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => void handleExtract()}
              disabled={loading || inputText.trim().length < 30}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Extracting key information...</span>
                </>
              ) : (
                <span>Extract key reading</span>
              )}
            </button>
          </div>
        </section>

        {/* Extracted Output */}
        <section aria-label="Extracted key information" aria-live="polite" className="lg:col-span-7">
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 min-h-[520px] flex flex-col"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Extracted reading guide
              </h2>
              {result && (
                <div className="flex flex-wrap items-center gap-2">
                  <SpeakButton text={plainOutput} />
                  <CopyButton text={plainOutput} />
                  <button
                    type="button"
                    onClick={() => sendTextToTool('/read', plainOutput)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reader</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendTextToTool('/simplify', inputText)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Simplify</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile('accessify-key-reading.txt', plainOutput)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save</span>
                  </button>
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3">
                <Loader2 className="w-7 h-7 text-blue-700 dark:text-blue-400 animate-spin" aria-hidden="true" />
                <p className="font-medium text-slate-900 dark:text-white">
                  Extracting headings, quotes, and facts...
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                  Using only statements explicitly present in your source text.
                </p>
              </div>
            ) : !result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3 max-w-sm mx-auto">
                <ListChecks className="w-8 h-8 text-slate-400" aria-hidden="true" />
                <p className="font-medium text-slate-900 dark:text-white">
                  No key reading extracted yet
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Paste or upload a document, choose an extraction focus, and select Extract key reading to generate a grounded outline.
                </p>
              </div>
            ) : (
              <article className="space-y-6 pt-5">
                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {result.title}
                  </h3>
                  <p className="text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                    {result.overview}
                  </p>
                </div>

                {result.headings.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Sections &amp; headings
                    </h4>
                    <ol className="space-y-3">
                      {result.headings.map((sec, idx) => (
                        <li key={`${sec.heading}-${idx}`} className="text-sm leading-relaxed">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {String(idx + 1).padStart(2, '0')}. {sec.heading}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5">{sec.summary}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {result.keyPoints.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Key points
                    </h4>
                    <ul className="space-y-2 list-disc list-inside text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {result.keyPoints.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.importantSentences.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Important sentences from source
                    </h4>
                    <div className="space-y-2.5">
                      {result.importantSentences.map((sentence, idx) => (
                        <p
                          key={idx}
                          className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
                        >
                          “{sentence}”
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {(result.factsAndDates.length > 0 || result.actionItems.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                    {result.factsAndDates.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Dates &amp; figures
                        </h4>
                        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                          {result.factsAndDates.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {result.actionItems.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Required actions
                        </h4>
                        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                          {result.actionItems.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {result.uncertaintyNote && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
                    <strong>Source limitations note:</strong> {result.uncertaintyNote}
                  </p>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Extracted strictly from your input by {result.provider} ({result.model}) · Stateless request.
                </p>
              </article>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
