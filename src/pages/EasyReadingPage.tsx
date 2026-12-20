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
import { SIMPLIFY_SAMPLES } from '../lib/samples';
import { countWords, downloadTextFile, estimateReadingMinutes } from '../lib/speech';
import { postJsonWithTimeout, readTextDocumentFile, TEXT_FILE_ACCEPT } from '../lib/apiClient';
import type { SimplificationLevel, SimplifyTextResponse } from '../types/accessibility';
import { CopyButton, SpeakButton } from '../components/ActionButtons';
import { DictateButton } from '../components/DictateButton';

const LEVEL_OPTIONS: Array<{ value: SimplificationLevel; label: string; hint: string }> = [
  { value: 'plain', label: 'Plain language', hint: 'Everyday clarity, full meaning' },
  { value: 'summary', label: 'Simple summary', hint: 'Brief overview & core facts' },
  { value: 'beginner', label: 'Beginner friendly', hint: 'Explains specialized terms' },
  { value: 'structured', label: 'Structured guide', hint: 'Steps, rules & deadlines' },
];

export function EasyReadingPage() {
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

  const [inputText, setInputText] = useState(SIMPLIFY_SAMPLES[0].text);
  const [level, setLevel] = useState<SimplificationLevel>('plain');
  const [language, setLanguage] = useState<string>(settings.language);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<SimplifyTextResponse | null>(null);
  const [outputTab, setOutputTab] = useState<'simplified' | 'compare'>('simplified');
  const [sourceNote, setSourceNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const incoming = consumePendingText('/simplify');
    if (incoming) {
      setInputText(incoming);
      setResult(null);
      setErrorMessage('');
      setSourceNote('Loaded from previous tool');
    }
  }, [consumePendingText]);

  const originalWords = useMemo(() => countWords(inputText), [inputText]);

  const resultWords = useMemo(() => {
    if (!result) return 0;
    const joined = [result.summary, ...result.paragraphs, ...result.keyPoints].join(' ');
    return countWords(joined);
  }, [result]);

  const plainOutput = useMemo(() => {
    if (!result) return '';
    const sections = [result.title, '', result.summary, ''];
    if (result.highlights.length > 0) {
      sections.push('Important highlights:');
      result.highlights.forEach((h) => sections.push(`! ${h}`));
      sections.push('');
    }
    result.paragraphs.forEach((p) => sections.push(p, ''));
    if (result.keyPoints.length > 0) {
      sections.push('Key takeaways:');
      result.keyPoints.forEach((pt) => sections.push(`- ${pt}`));
      sections.push('');
    }
    if (result.glossary.length > 0) {
      sections.push('Simple definitions:');
      result.glossary.forEach((g) => sections.push(`${g.term}: ${g.meaning}`));
      sections.push('');
    }
    if (result.limitationsNote) {
      sections.push(`Note: ${result.limitationsNote}`);
    }
    return sections.join('\n').trim();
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

  const handleSimplify = async () => {
    if (inputText.trim().length < 15) {
      setErrorMessage('Enter at least 15 characters of text to simplify.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    const response = await postJsonWithTimeout<SimplifyTextResponse>('/api/ai/simplify', {
      text: inputText,
      level,
      language,
    });

    setLoading(false);

    if (!response.ok) {
      setErrorMessage(response.message);
      announce(`Error: ${response.message}`);
      return;
    }

    setResult(response.data);
    setOutputTab('simplified');
    announce('Simplified version ready.');
    logActivity({
      tool: 'simplify',
      title: response.data.title,
      preview: response.data.summary.slice(0, 96),
      route: '/simplify',
    });
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Server-side AI editor ·{' '}
          {healthLoading
            ? 'Checking provider status'
            : health?.aiConfigured
              ? `Configured (${health.provider})`
              : 'Provider not configured'}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Easy Reading
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Convert dense legal clauses, clinical notes, policies, or academic writing into clear, structured language with highlighted deadlines and conditions—preserving original meaning.
        </p>
      </div>

      {!healthLoading && health && !health.aiConfigured && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">AI simplification provider is not configured</p>
            <p>
              ACCESSIFY AI never generates fake simplifications. Configure{' '}
              <code className="font-mono text-xs px-1 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/60">
                GEMINI_API_KEY
              </code>{' '}
              in the server environment to enable live plain-language rewrites.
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
          {inputText.trim().length >= 15 && !loading && (
            <button
              type="button"
              onClick={() => void handleSimplify()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-400 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Complex Input */}
        <section aria-label="Original complex text" className="lg:col-span-6 space-y-5">
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor="simplify-input" className="text-sm font-semibold text-slate-900 dark:text-white">
                  Complex text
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
              {SIMPLIFY_SAMPLES.map((sample) => (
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
              id="simplify-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={9}
              maxLength={18000}
              placeholder="Paste complex policy, academic, or medical text here..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] p-4 text-base text-slate-900 dark:text-slate-100 leading-relaxed placeholder:text-slate-400 resize-y"
            />

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {originalWords} words · {inputText.length.toLocaleString()} / 18,000 chars · {estimateReadingMinutes(originalWords)}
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

            <fieldset className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <legend className="text-sm font-semibold text-slate-900 dark:text-white">
                Reading difficulty level
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LEVEL_OPTIONS.map((option) => {
                  const active = level === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setLevel(option.value)}
                      aria-pressed={active}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {option.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {option.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <label htmlFor="simplify-lang" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Output language
              </label>
              <select
                id="simplify-lang"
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
              onClick={() => void handleSimplify()}
              disabled={loading || inputText.trim().length < 15}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Simplifying text...</span>
                </>
              ) : (
                <span>Simplify text</span>
              )}
            </button>
          </div>
        </section>

        {/* Right: Simplified Result */}
        <section aria-label="Simplified readable output" aria-live="polite" className="lg:col-span-6">
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 min-h-[480px] flex flex-col"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Simplified explanation
                </h2>
                {result && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {originalWords} → {resultWords} words · {estimateReadingMinutes(resultWords)} read
                  </p>
                )}
              </div>

              {result && (
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'simplified'}
                    onClick={() => setOutputTab('simplified')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      outputTab === 'simplified'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Simplified
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'compare'}
                    onClick={() => setOutputTab('compare')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      outputTab === 'compare'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Compare
                  </button>
                </div>
              )}
            </div>

            {result && (
              <div className="flex flex-wrap items-center gap-2 py-3 border-b border-slate-200 dark:border-slate-800">
                <SpeakButton text={plainOutput} />
                <CopyButton text={plainOutput} />
                <button
                  type="button"
                  onClick={() => sendTextToTool('/read', plainOutput)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open in Reader</span>
                </button>
                <button
                  type="button"
                  onClick={() => sendTextToTool('/key-reading', inputText)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Key points</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile('accessify-simplified.txt', plainOutput)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3">
                <Loader2 className="w-7 h-7 text-blue-700 dark:text-blue-400 animate-spin" aria-hidden="true" />
                <p className="font-medium text-slate-900 dark:text-white">
                  Rewriting in clearer language...
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                  Preserving facts, deadlines, and conditions while improving readability.
                </p>
              </div>
            ) : !result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3 max-w-sm mx-auto">
                <BookOpen className="w-8 h-8 text-slate-400" aria-hidden="true" />
                <p className="font-medium text-slate-900 dark:text-white">
                  Your simplified text will appear here
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Select a reading difficulty level and choose Simplify text to get highlighted rules, clear paragraphs, and a plain-language glossary.
                </p>
              </div>
            ) : outputTab === 'compare' ? (
              <div className="space-y-5 pt-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Original ({originalWords} words)
                  </p>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-h-60 overflow-y-auto whitespace-pre-line">
                    {inputText}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Simplified ({resultWords} words)
                  </p>
                  <div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-sm text-slate-900 dark:text-slate-100 leading-relaxed space-y-2.5">
                    <p className="font-semibold">{result.summary}</p>
                    {result.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <article className="space-y-6 pt-5">
                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {result.title}
                  </h3>
                  <p className="text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                    {result.summary}
                  </p>
                </div>

                {result.highlights.length > 0 && (
                  <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/30 p-4 space-y-2">
                    <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Important information to notice</span>
                    </p>
                    <ul className="space-y-1.5 text-sm text-amber-950 dark:text-amber-100 list-disc list-inside leading-relaxed">
                      {result.highlights.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-3.5 text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                  {result.paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>

                {result.keyPoints.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Key takeaways
                    </h4>
                    <ul className="space-y-2 list-disc list-inside text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {result.keyPoints.map((point, idx) => (
                        <li key={idx}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.glossary.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Terms explained simply
                    </h4>
                    <dl className="space-y-2.5">
                      {result.glossary.map((entry, idx) => (
                        <div key={`${entry.term}-${idx}`} className="text-sm leading-relaxed">
                          <dt className="font-semibold text-slate-900 dark:text-white inline">
                            {entry.term}:{' '}
                          </dt>
                          <dd className="text-slate-700 dark:text-slate-300 inline">
                            {entry.meaning}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {result.limitationsNote && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
                    <strong>Accuracy note:</strong> {result.limitationsNote}
                  </p>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Processed by {result.provider} ({result.model}) · Stateless request, not retained by ACCESSIFY AI.
                </p>
              </article>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
