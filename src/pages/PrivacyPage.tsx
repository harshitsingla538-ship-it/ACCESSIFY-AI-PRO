import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

export function PrivacyPage() {
  const { clearAllLocalData, activity } = useAccessibility();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    clearAllLocalData();
    setConfirming(false);
    setCleared(true);
    window.setTimeout(() => setCleared(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="space-y-4">
        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
          Privacy &amp; Data Handling
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          Privacy Information
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          Accessibility tools often handle sensitive personal documents, photos, and spoken conversations. ACCESSIFY AI is designed to collect as little data as possible and clearly explain every data boundary.
        </p>
      </div>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          What stays on your device
        </h2>
        <ul className="space-y-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed list-disc list-inside">
          <li><strong>Accessibility preferences:</strong> Theme, font size, high contrast, readable font, reduced motion, focus outlines, and language are stored solely in your browser’s <code className="font-mono text-sm">localStorage</code>.</li>
          <li><strong>Text to Speech (Read Anything):</strong> Uses your browser’s built-in SpeechSynthesis engine. Text entered there is never sent to ACCESSIFY AI servers.</li>
          <li><strong>Recent session list:</strong> Short preview titles are stored locally in your browser so you can revisit tools. No central database or user account is created.</li>
        </ul>
      </section>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          What leaves your device
        </h2>
        <ul className="space-y-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed list-disc list-inside">
          <li><strong>Image Understanding:</strong> When you click <em>Generate description</em>, the uploaded image and optional context hint are sent through our server-side route to Google Gemini with stateless mode enabled (<code className="font-mono text-sm">store: false</code>). ACCESSIFY AI does not write uploaded images to disk.</li>
          <li><strong>Easy Reading &amp; Key Reading:</strong> When you submit text, the passage is sent through our server-side route to Google Gemini with stateless mode enabled (<code className="font-mono text-sm">store: false</code>). Avoid submitting passwords, payment details, or confidential government IDs.</li>
          <li><strong>Live Captions &amp; Voice Dictation:</strong> ACCESSIFY AI does not record or upload microphone audio. However, some browsers (such as Chrome and Edge) route Web Speech Recognition audio to their own vendor speech service. Review your browser’s privacy policy if captioning confidential meetings.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Security safeguards
        </h2>
        <ul className="space-y-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed list-disc list-inside">
          <li>AI provider API keys stay strictly on the server inside environment variables and are never included in browser code.</li>
          <li>Uploaded images are checked for allowed MIME types, file signature header bytes, and a 5 MB size cap; text inputs are capped at 18,000 characters.</li>
          <li>Server AI routes apply per-IP rate limiting (20 requests per minute) to prevent accidental overuse.</li>
          <li>No advertising trackers, analytics scripts, or third-party cookies are loaded.</li>
        </ul>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Note: These practices reduce risk, but ACCESSIFY AI does not claim formal privacy or regulatory certifications (such as HIPAA, GDPR audit certification, or SOC 2).
        </p>
      </section>

      <section
        data-surface="panel"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Manage local browser data
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Clear your saved accessibility preferences and {activity.length} local activity {activity.length === 1 ? 'entry' : 'entries'} from this browser immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!confirming ? (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Clear all local data</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-red-700 text-white hover:bg-red-800 transition-colors cursor-pointer"
              >
                <span>Confirm reset &amp; clear</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </>
          )}

          {cleared && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-300" role="status">
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Local data cleared</span>
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
