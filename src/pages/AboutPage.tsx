import { ArrowRight } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

export function AboutPage() {
  const { navigate } = useAccessibility();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-14">
      <div className="space-y-4">
        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
          TC3 · Accessible Everything
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          About ACCESSIFY AI
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          One Digital World. Accessible to Everyone. ACCESSIFY AI is built to remove everyday friction for blind and low-vision users, deaf and hard-of-hearing users, and readers who face barriers with dense or jargon-heavy digital content.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Engineering approach
        </h2>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Instead of wrapping a single text box around a cloud API, ACCESSIFY AI pairs free browser-native standards with focused, stateless server-side AI endpoints. This keeps routine speech playback instant and private while reserving AI calls strictly for multimodal vision and plain-language rewriting.
        </p>

        <div
          data-surface="panel"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-x-auto mt-4"
        >
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th scope="col" className="px-6 py-3.5">Layer</th>
                <th scope="col" className="px-6 py-3.5">Technology</th>
                <th scope="col" className="px-6 py-3.5">Cost / Quota Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
              <tr>
                <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">Frontend</td>
                <td className="px-6 py-3.5">React 19, TypeScript, Vite, Tailwind CSS v4</td>
                <td className="px-6 py-3.5">Open source · ₹0</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">Text to Speech</td>
                <td className="px-6 py-3.5">Browser SpeechSynthesis API</td>
                <td className="px-6 py-3.5">Built into browser · ₹0</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">Live Captions</td>
                <td className="px-6 py-3.5">Browser SpeechRecognition API</td>
                <td className="px-6 py-3.5">Built into supported browsers · ₹0</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">Vision &amp; Simplification</td>
                <td className="px-6 py-3.5">Express / Vercel Serverless + Google Gemini API</td>
                <td className="px-6 py-3.5">Requires API key · Subject to provider tier &amp; rate limits</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">Hosting</td>
                <td className="px-6 py-3.5">Vercel Hobby tier + GitHub</td>
                <td className="px-6 py-3.5">Free hobby tier with usage caps</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Accessibility features built into the interface
        </h2>
        <ul className="space-y-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed list-disc list-inside">
          <li>Semantic landmarks (<code className="font-mono text-sm">header</code>, <code className="font-mono text-sm">nav</code>, <code className="font-mono text-sm">main</code>, <code className="font-mono text-sm">footer</code>) and skip-to-content navigation.</li>
          <li>Global font scaling (90% to 140%) and adjustable text &amp; line spacing presets (Standard, Relaxed, Wide).</li>
          <li>Light, Dark, and High Contrast themes without fragile color overrides.</li>
          <li>Dyslexia-friendly font toggle using Atkinson Hyperlegible for improved character distinction.</li>
          <li>Voice dictation and read-aloud support where supported by the user’s browser.</li>
          <li>Polite <code className="font-mono text-sm">aria-live</code> announcements for navigation, playback, copy actions, and errors.</li>
          <li>Reduced motion respect through both OS preference and an explicit in-app switch.</li>
        </ul>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Note: ACCESSIFY AI is designed using recognized accessibility practices, but it has not undergone independent third-party WCAG or privacy certification audits.
        </p>
      </section>

      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
        >
          <span>Open Accessibility Workspace</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/privacy')}
          className="px-5 py-3 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Read Privacy Information
        </button>
      </div>
    </div>
  );
}
