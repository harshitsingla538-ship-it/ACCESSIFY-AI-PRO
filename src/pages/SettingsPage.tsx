import { RotateCcw } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import type { FontScale, TextSpacingMode } from '../types/accessibility';

const FONT_SCALES: Array<{ value: FontScale; label: string }> = [
  { value: 90, label: '90% Small' },
  { value: 100, label: '100% Default' },
  { value: 112.5, label: '112.5% Comfortable' },
  { value: 125, label: '125% Large' },
  { value: 140, label: '140% Extra Large' },
];

const TEXT_SPACINGS: Array<{ value: TextSpacingMode; label: string; hint: string }> = [
  { value: 'normal', label: 'Standard', hint: 'Default line & letter spacing' },
  { value: 'relaxed', label: 'Relaxed', hint: 'Wider lines & gentle tracking' },
  { value: 'wide', label: 'Wide', hint: 'Generous spacing for easier tracking' },
];

const SHORTCUTS = [
  { keys: 'Alt + 1', action: 'Go to Home page' },
  { keys: 'Alt + 2', action: 'Go to Accessibility Dashboard' },
  { keys: 'Alt + 3', action: 'Open Read Anything (Text to Speech)' },
  { keys: 'Alt + 4', action: 'Open Live Captions (Speech to Text)' },
  { keys: 'Alt + 5', action: 'Open Image Understanding' },
  { keys: 'Alt + 6', action: 'Open Easy Reading (Text Simplification)' },
  { keys: 'Alt + 7', action: 'Open Key Reading (Content Extraction)' },
  { keys: 'Alt + 8', action: 'Open Accessibility Settings' },
  { keys: 'Alt + T', action: 'Toggle Light / Dark theme' },
  { keys: 'Alt + C', action: 'Toggle High Contrast mode' },
];

function SwitchRow({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="space-y-1">
        <label htmlFor={id} className="text-sm font-semibold text-slate-900 dark:text-white cursor-pointer">
          {title}
        </label>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
          checked
            ? 'bg-blue-700 border-blue-700 dark:bg-blue-500 dark:border-blue-500'
            : 'bg-slate-200 border-slate-300 dark:bg-slate-800 dark:border-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { settings, updateSettings, resetSettings, announce, t } = useAccessibility();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Global preferences · Saved locally in your browser
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {t.settings.title}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            {t.settings.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={resetSettings}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.resetSettings}</span>
        </button>
      </div>

      {/* Live Preview Strip */}
      <section
        aria-label="Live typography and contrast preview"
        data-surface="panel"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-2"
      >
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Live preview
        </p>
        <p className="text-base text-slate-900 dark:text-slate-100 leading-relaxed max-w-3xl">
          Clear typography, generous spacing, and high-contrast surfaces help people read faster and with less visual fatigue. Adjust any toggle below to see the interface respond immediately.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Display & Contrast */}
          <section
            aria-labelledby="appearance-heading"
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5"
          >
            <h2 id="appearance-heading" className="text-base font-bold text-slate-900 dark:text-white">
              {t.settings.appearance}
            </h2>

            <div className="space-y-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">Theme</span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg" role="group" aria-label="Color theme">
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ theme: 'light' });
                    announce('Light theme activated.');
                  }}
                  aria-pressed={settings.theme === 'light'}
                  className={`py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    settings.theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.common.lightMode}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ theme: 'dark' });
                    announce('Dark theme activated.');
                  }}
                  aria-pressed={settings.theme === 'dark'}
                  className={`py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    settings.theme === 'dark'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.common.darkMode}
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
              <SwitchRow
                id="toggle-high-contrast"
                title="High contrast mode"
                description="Maximizes foreground-to-background contrast and sharpens panel borders across light and dark themes."
                checked={settings.highContrast}
                onChange={(next) => {
                  updateSettings({ highContrast: next });
                  announce(`High contrast mode ${next ? 'enabled' : 'disabled'}.`);
                }}
              />
            </div>
          </section>

          {/* Typography */}
          <section
            aria-labelledby="typography-heading"
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5"
          >
            <h2 id="typography-heading" className="text-base font-bold text-slate-900 dark:text-white">
              {t.settings.typography}
            </h2>

            <fieldset className="space-y-2.5">
              <legend className="text-sm font-semibold text-slate-900 dark:text-white">
                Global font size ({settings.fontScale}%)
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {FONT_SCALES.map((scale) => {
                  const active = settings.fontScale === scale.value;
                  return (
                    <button
                      key={scale.value}
                      type="button"
                      onClick={() => {
                        updateSettings({ fontScale: scale.value });
                        announce(`Font size set to ${scale.value} percent.`);
                      }}
                      aria-pressed={active}
                      className={`px-3 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {scale.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <legend className="text-sm font-semibold text-slate-900 dark:text-white">
                Text &amp; line spacing
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {TEXT_SPACINGS.map((option) => {
                  const active = settings.textSpacing === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        updateSettings({ textSpacing: option.value });
                        announce(`Text spacing set to ${option.label}.`);
                      }}
                      aria-pressed={active}
                      className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <p className="text-sm font-semibold">{option.label}</p>
                      <p className="text-xs opacity-80 mt-0.5">{option.hint}</p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <SwitchRow
                id="toggle-readable-font"
                title="Dyslexia-friendly / readable font (Atkinson Hyperlegible)"
                description="Switches the entire application to Atkinson Hyperlegible with slightly wider character and line spacing for easier character recognition."
                checked={settings.readableFont}
                onChange={(next) => {
                  updateSettings({ readableFont: next });
                  announce(`Readable font ${next ? 'enabled' : 'disabled'}.`);
                }}
              />
            </div>
          </section>

          {/* Motion & Focus */}
          <section
            aria-labelledby="motion-heading"
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
          >
            <h2 id="motion-heading" className="text-base font-bold text-slate-900 dark:text-white">
              {t.settings.motionFocus}
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              <SwitchRow
                id="toggle-reduced-motion"
                title="Reduced motion"
                description="Turns off transitions, smooth scrolling, and decorative animations across all pages."
                checked={settings.reducedMotion}
                onChange={(next) => {
                  updateSettings({ reducedMotion: next });
                  announce(`Reduced motion ${next ? 'enabled' : 'disabled'}.`);
                }}
              />
              <SwitchRow
                id="toggle-enhanced-focus"
                title="Enhanced focus indicators"
                description="Displays thicker, high-visibility amber outlines around whichever link, button, or field has keyboard focus."
                checked={settings.enhancedFocus}
                onChange={(next) => {
                  updateSettings({ enhancedFocus: next });
                  announce(`Enhanced focus indicators ${next ? 'enabled' : 'disabled'}.`);
                }}
              />
            </div>
          </section>
        </div>

        {/* Right Column: Language + Shortcuts */}
        <div className="lg:col-span-5 space-y-6">
          <section
            aria-labelledby="language-heading"
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
          >
            <h2 id="language-heading" className="text-base font-bold text-slate-900 dark:text-white">
              {t.settings.language}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Translates core navigation, headings, and shared actions. AI tools also default to this language.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      updateSettings({ language: lang.code });
                      announce(`Interface language changed to ${lang.label}.`);
                    }}
                    aria-pressed={active}
                    className={`px-3.5 py-2.5 text-left rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {lang.nativeLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{lang.label}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="shortcuts-heading"
            data-surface="panel"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 id="shortcuts-heading" className="text-base font-bold text-slate-900 dark:text-white">
                {t.settings.shortcuts}
              </h2>
            </div>
            <table className="w-full text-sm text-left border-collapse">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {SHORTCUTS.map((row) => (
                  <tr key={row.keys}>
                    <td className="px-6 py-2.5 font-mono text-xs text-slate-900 dark:text-white whitespace-nowrap">
                      {row.keys}
                    </td>
                    <td className="px-6 py-2.5 text-slate-600 dark:text-slate-300">
                      {row.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
}
