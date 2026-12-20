import {
  ArrowRight,
  BookOpen,
  Image as ImageIcon,
  ListChecks,
  Mic,
  RefreshCw,
  Settings,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { AppRoute, FontScale, TextSpacingMode } from '../types/accessibility';

const TOOL_CARDS: Array<{
  route: AppRoute;
  title: string;
  description: string;
  icon: typeof Volume2;
  category: string;
}> = [
  {
    route: '/read',
    title: 'Read Anything',
    description: 'Read pasted text or uploaded files aloud with speed, pitch, sentence navigation, and reader view.',
    icon: Volume2,
    category: 'Browser-native',
  },
  {
    route: '/captions',
    title: 'Live Captions',
    description: 'Capture live microphone speech into large, readable, exportable captions in real time.',
    icon: Mic,
    category: 'Browser API',
  },
  {
    route: '/images',
    title: 'Image Understanding',
    description: 'Generate alt text, detailed descriptions, contextual meaning, OCR text, and clarity notes.',
    icon: ImageIcon,
    category: 'Server-side AI',
  },
  {
    route: '/simplify',
    title: 'Easy Reading',
    description: 'Rewrite dense text into simpler levels with highlighted warnings, compare view, and glossaries.',
    icon: BookOpen,
    category: 'Server-side AI',
  },
  {
    route: '/key-reading',
    title: 'Key Reading',
    description: 'Extract headings, key points, exact quoted sentences, dates, and actions strictly from the source.',
    icon: ListChecks,
    category: 'Server-side AI',
  },
];

const QUICK_FONT_SCALES: FontScale[] = [100, 112.5, 125, 140];
const QUICK_SPACINGS: Array<{ value: TextSpacingMode; label: string }> = [
  { value: 'normal', label: 'Standard' },
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'wide', label: 'Wide' },
];

export function DashboardPage() {
  const {
    navigate,
    capabilities,
    health,
    healthLoading,
    refreshHealth,
    activity,
    clearActivity,
    settings,
    updateSettings,
    announce,
  } = useAccessibility();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            One Digital World. Accessible to Everyone.
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Accessibility Dashboard
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Adjust your reading preferences instantly, launch any accessibility tool, verify browser and AI readiness, or revisit local session history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshHealth()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${healthLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Recheck readiness</span>
        </button>
      </div>

      {/* Live Quick Accessibility Preferences Bar */}
      <section
        aria-label="Quick reading preferences"
        data-surface="panel"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Quick reading preferences
          </h2>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All settings</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Text size</p>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="Quick font size">
              {QUICK_FONT_SCALES.map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => {
                    updateSettings({ fontScale: scale });
                    announce(`Font size set to ${scale} percent.`);
                  }}
                  aria-pressed={settings.fontScale === scale}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                    settings.fontScale === scale
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {scale}%
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Text spacing</p>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="Quick text spacing">
              {QUICK_SPACINGS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    updateSettings({ textSpacing: opt.value });
                    announce(`Text spacing set to ${opt.label}.`);
                  }}
                  aria-pressed={settings.textSpacing === opt.value}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    settings.textSpacing === opt.value
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-4">
            <button
              type="button"
              onClick={() => {
                const next = !settings.highContrast;
                updateSettings({ highContrast: next });
                announce(`High contrast ${next ? 'enabled' : 'disabled'}.`);
              }}
              aria-pressed={settings.highContrast}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                settings.highContrast
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-yellow-300 dark:text-black dark:border-yellow-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              High contrast: {settings.highContrast ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !settings.readableFont;
                updateSettings({ readableFont: next });
                announce(`Dyslexia-friendly font ${next ? 'enabled' : 'disabled'}.`);
              }}
              aria-pressed={settings.readableFont}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                settings.readableFont
                  ? 'bg-blue-700 text-white border-blue-700 dark:bg-blue-500 dark:border-blue-500'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Readable font: {settings.readableFont ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !settings.reducedMotion;
                updateSettings({ reducedMotion: next });
                announce(`Reduced motion ${next ? 'enabled' : 'disabled'}.`);
              }}
              aria-pressed={settings.reducedMotion}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                settings.reducedMotion
                  ? 'bg-blue-700 text-white border-blue-700 dark:bg-blue-500 dark:border-blue-500'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Reduced motion: {settings.reducedMotion ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </section>

      {/* Tool Launch Grid */}
      <section aria-label="Accessibility tools" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TOOL_CARDS.map((card, idx) => {
          const Icon = card.icon;
          const isAiTool =
            card.route === '/images' || card.route === '/simplify' || card.route === '/key-reading';
          const statusText = (() => {
            if (card.route === '/read') {
              return capabilities.speechSynthesis ? 'Available in browser' : 'Reader view only';
            }
            if (card.route === '/captions') {
              return capabilities.speechRecognition ? 'Available in browser' : 'Use Chrome, Edge, or Safari';
            }
            if (healthLoading) return 'Checking AI server';
            return health?.aiConfigured ? 'AI provider ready' : 'Server key required';
          })();

          return (
            <button
              key={card.route}
              type="button"
              onClick={() => navigate(card.route)}
              data-surface="panel"
              className={`text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 hover:border-blue-600/60 dark:hover:border-blue-400/60 transition-colors flex flex-col justify-between gap-5 cursor-pointer group ${
                idx === 0 ? 'lg:col-span-2' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <Icon className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {card.category}
                  </span>
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {card.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
                <span
                  className={
                    isAiTool && health && !health.aiConfigured
                      ? 'text-amber-700 dark:text-amber-300 font-medium'
                      : 'text-slate-600 dark:text-slate-400'
                  }
                >
                  {statusText}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 group-hover:underline underline-offset-4 whitespace-nowrap">
                  <span>Open tool</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Readiness Matrix */}
        <section
          aria-labelledby="readiness-heading"
          data-surface="panel"
          className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 id="readiness-heading" className="text-sm font-semibold text-slate-900 dark:text-white">
              Environment readiness
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                <tr>
                  <th scope="row" className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                    SpeechSynthesis (TTS)
                  </th>
                  <td className="px-6 py-3.5 text-right font-medium text-slate-900 dark:text-white">
                    {capabilities.speechSynthesis ? 'Supported' : 'Not available'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                    SpeechRecognition (STT)
                  </th>
                  <td className="px-6 py-3.5 text-right font-medium text-slate-900 dark:text-white">
                    {capabilities.speechRecognition ? 'Supported' : 'Not available'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                    Microphone API
                  </th>
                  <td className="px-6 py-3.5 text-right font-medium text-slate-900 dark:text-white">
                    {capabilities.mediaDevices ? 'Available' : 'Unavailable'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                    Server AI (Vision, Easy &amp; Key Reading)
                  </th>
                  <td className="px-6 py-3.5 text-right font-medium text-slate-900 dark:text-white">
                    {healthLoading
                      ? 'Checking...'
                      : health?.aiConfigured
                        ? 'Configured'
                        : 'Key not set'}
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                    Active display preferences
                  </th>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {settings.theme} · {settings.fontScale}% · {settings.textSpacing}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Local Session Activity */}
        <section
          aria-labelledby="activity-heading"
          data-surface="panel"
          className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <h2 id="activity-heading" className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent local activity
            </h2>
            {activity.length > 0 && (
              <button
                type="button"
                onClick={clearActivity}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear history</span>
              </button>
            )}
          </div>

          {activity.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No recent sessions yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                Work you complete in any of the five accessibility tools appears here privately in browser storage.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {activity.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => navigate(item.route)}
                    className="w-full text-left px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="capitalize font-medium">{item.tool.replace('-', ' ')}</span>
                      <span className="font-mono tabular-nums">
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                      {item.preview}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
