import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Image as ImageIcon,
  ListChecks,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { SAMPLE_EXHIBIT_IMAGE_URL } from '../lib/samples';
import { formatBytes } from '../lib/speech';
import { postJsonWithTimeout } from '../lib/apiClient';
import type { DescriptionMode, ImageDescriptionResponse } from '../types/accessibility';
import { CopyButton, SpeakButton } from '../components/ActionButtons';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

interface SelectedImage {
  name: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  dataUrl: string;
}

const MODE_OPTIONS: Array<{ value: DescriptionMode; label: string; hint: string }> = [
  { value: 'detailed', label: 'Detailed description', hint: 'Subjects, setting, actions, and text' },
  { value: 'alt', label: 'Concise alt text', hint: 'Screen-reader ready under 160 chars' },
  { value: 'ocr', label: 'Read visible text', hint: 'Signs, labels, and printed words' },
  { value: 'layout', label: 'Spatial layout', hint: 'Foreground, background, left/right cues' },
];

export function ImageUnderstandingPage() {
  const { health, healthLoading, announce, logActivity, settings, sendTextToTool } =
    useAccessibility();
  const [selected, setSelected] = useState<SelectedImage | null>(null);
  const [mode, setMode] = useState<DescriptionMode>('detailed');
  const [language, setLanguage] = useState<string>(settings.language);
  const [contextHint, setContextHint] = useState('');
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<ImageDescriptionResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const processDataUrl = (name: string, mimeType: string, size: number, dataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setSelected({
        name,
        mimeType,
        size,
        width: img.naturalWidth,
        height: img.naturalHeight,
        dataUrl,
      });
      setResult(null);
      setErrorMessage('');
      announce(`Loaded image ${name}.`);
    };
    img.onerror = () => {
      setErrorMessage('The selected file appears corrupted or cannot be decoded as an image.');
    };
    img.src = dataUrl;
  };

  const handleFile = (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrorMessage('Unsupported image format. Please choose a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size === 0) {
      setErrorMessage('The selected image file is empty.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage('This image is larger than 5 MB. Please upload a smaller image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processDataUrl(file.name, file.type, file.size, reader.result);
      }
    };
    reader.onerror = () => {
      setErrorMessage('Could not read the uploaded image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const loadSampleImage = async () => {
    setErrorMessage('');
    try {
      const response = await fetch(SAMPLE_EXHIBIT_IMAGE_URL);
      if (!response.ok) throw new Error('Failed to load sample image.');
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          processDataUrl(
            'conservatory-wayfinding-sample.jpg',
            blob.type || 'image/jpeg',
            blob.size,
            reader.result
          );
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setErrorMessage('Could not load the built-in sample image. Please upload your own photo.');
    }
  };

  const prepareImageForUpload = async (
    imgState: SelectedImage
  ): Promise<{ dataUrl: string; mimeType: string }> => {
    const MAX_DIM = 1280;
    if (
      imgState.size <= 350 * 1024 &&
      imgState.width <= MAX_DIM &&
      imgState.height <= MAX_DIM
    ) {
      return { dataUrl: imgState.dataUrl, mimeType: imgState.mimeType };
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
        const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
        const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: imgState.dataUrl, mimeType: imgState.mimeType });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.84),
          mimeType: 'image/jpeg',
        });
      };
      img.onerror = () => resolve({ dataUrl: imgState.dataUrl, mimeType: imgState.mimeType });
      img.src = imgState.dataUrl;
    });
  };

  const handleAnalyze = async () => {
    if (!selected) {
      setErrorMessage('Please upload or load an image before generating a description.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    const optimized = await prepareImageForUpload(selected);

    const response = await postJsonWithTimeout<ImageDescriptionResponse>(
      '/api/ai/describe-image',
      {
        imageBase64: optimized.dataUrl,
        mimeType: optimized.mimeType,
        mode,
        language,
        contextHint: contextHint.trim(),
      },
      60000
    );

    setLoading(false);

    if (!response.ok) {
      setErrorMessage(response.message);
      announce(`Error: ${response.message}`);
      return;
    }

    setResult(response.data);
    announce('Image description generated successfully.');
    logActivity({
      tool: 'images',
      title: `Image description · ${selected.name}`,
      preview: (response.data.altText || response.data.description).slice(0, 96),
      route: '/images',
    });
  };

  const combinedCopyText = result
    ? [
        `Alt text: ${result.altText}`,
        '',
        result.description,
        result.contextualExplanation ? `\nContext: ${result.contextualExplanation}` : '',
        result.visibleText ? `\nVisible text:\n${result.visibleText}` : '',
        result.keyElements.length > 0 ? `\nKey elements: ${result.keyElements.join(', ')}` : '',
        result.confidenceNote ? `\nClarity note: ${result.confidenceNote}` : '',
      ]
        .filter((line) => line !== undefined)
        .join('\n')
        .trim()
    : '';

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Server-side AI vision ·{' '}
          {healthLoading
            ? 'Checking provider status'
            : health?.aiConfigured
              ? `Configured (${health.provider})`
              : 'Provider not configured'}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Image Understanding
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Upload a photograph, sign, diagram, or printed notice to generate screen-reader alt text, contextual explanations, visible text transcriptions, and honest clarity notes.
        </p>
      </div>

      {!healthLoading && health && !health.aiConfigured && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">AI vision provider is not configured on this server</p>
            <p>
              ACCESSIFY AI never fabricates descriptions. Image preview, format validation, and dimension checks still work locally; configure{' '}
              <code className="font-mono text-xs px-1 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/60">
                GEMINI_API_KEY
              </code>{' '}
              in the server environment to enable live AI image descriptions.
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
          {selected && !loading && (
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-400 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload & Preview */}
        <section className="lg:col-span-6 space-y-5" aria-label="Image upload and options">
          <div
            data-surface="panel"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-6 transition-colors text-center ${
              dragging
                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(',')}
              className="sr-only"
              id="image-upload-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = '';
              }}
            />

            {!selected ? (
              <div className="py-6 space-y-4">
                <Upload className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Upload an image to analyze
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Drag and drop or choose a JPEG, PNG, WebP, or GIF file (up to 5 MB). Verified by file signature on the server.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>Choose image</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadSampleImage()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                    <span>Try sample photo</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-left">
                <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <img
                    src={selected.dataUrl}
                    alt={result?.altText || `Preview of uploaded file ${selected.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-80 object-contain mx-auto"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5 tabular-nums">
                    <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                      {selected.name}
                    </p>
                    <p>
                      {selected.width} × {selected.height} px · {formatBytes(selected.size)} ·{' '}
                      {selected.mimeType.replace('image/', '').toUpperCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        setResult(null);
                        setErrorMessage('');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4"
          >
            <fieldset className="space-y-2.5">
              <legend className="text-sm font-semibold text-slate-900 dark:text-white">
                Description style
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MODE_OPTIONS.map((option) => {
                  const active = mode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMode(option.value)}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="img-lang" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Output language
                </label>
                <select
                  id="img-lang"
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
              <div className="space-y-1.5">
                <label htmlFor="img-context" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Optional context
                </label>
                <input
                  id="img-context"
                  type="text"
                  maxLength={300}
                  value={contextHint}
                  onChange={(e) => setContextHint(e.target.value)}
                  placeholder="e.g., museum sign, lecture slide"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={!selected || loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating description...</span>
                </>
              ) : (
                <span>Generate description</span>
              )}
            </button>
          </div>
        </section>

        {/* Right: Generated Result */}
        <section aria-label="Generated image description" aria-live="polite" className="lg:col-span-6">
          <div
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 min-h-[420px] flex flex-col"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Accessibility output
              </h2>
              {result && (
                <div className="flex items-center gap-2">
                  <SpeakButton text={`${result.altText}. ${result.description}`} />
                  <CopyButton text={combinedCopyText} />
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3">
                <Loader2 className="w-7 h-7 text-blue-700 dark:text-blue-400 animate-spin" aria-hidden="true" />
                <p className="font-medium text-slate-900 dark:text-white">
                  Analyzing image with server AI vision...
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                  Extracting alt text, objective description, context, and visible printed text.
                </p>
              </div>
            ) : !result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3 max-w-sm mx-auto">
                <ImageIcon className="w-8 h-8 text-slate-400" aria-hidden="true" />
                <p className="font-medium text-slate-900 dark:text-white">
                  No description generated yet
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Upload an image (or load the sample conservatory photo) and select Generate description to run real AI vision analysis.
                </p>
              </div>
            ) : (
              <div className="space-y-6 pt-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Recommended alt text
                  </p>
                  <p className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                    {result.altText}
                  </p>
                </div>

                <div className="space-y-1.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Full description
                  </p>
                  <p className="text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {result.description}
                  </p>
                </div>

                {result.contextualExplanation && (
                  <div className="space-y-1.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Why it matters / contextual explanation
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {result.contextualExplanation}
                    </p>
                  </div>
                )}

                {result.visibleText && (
                  <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Visible text (OCR)
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => sendTextToTool('/read', result.visibleText)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" aria-hidden="true" />
                          <span>Read</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => sendTextToTool('/simplify', result.visibleText)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" aria-hidden="true" />
                          <span>Simplify</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => sendTextToTool('/key-reading', result.visibleText)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ListChecks className="w-3 h-3" aria-hidden="true" />
                          <span>Key points</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-sm font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                      {result.visibleText}
                    </pre>
                  </div>
                )}

                {result.keyElements.length > 0 && (
                  <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Key visible elements
                    </p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-700 dark:text-slate-300">
                      {result.keyElements.map((item, idx) => (
                        <li key={`${item}-${idx}`} className="inline-flex items-center gap-3">
                          <span>{item}</span>
                          {idx < result.keyElements.length - 1 && (
                            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.confidenceNote && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
                    <strong>Clarity &amp; confidence note:</strong> {result.confidenceNote}
                  </p>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generated by {result.provider} ({result.model}) · Stateless request, not retained by ACCESSIFY AI.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
