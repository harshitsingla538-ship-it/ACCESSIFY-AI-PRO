import { ArrowRight } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import {
  HERO_IMAGE_URL,
  SAMPLE_EXHIBIT_IMAGE_URL,
  SPEECH_STUDIO_IMAGE_URL,
} from '../lib/samples';
import type { AppRoute } from '../types/accessibility';

export function LandingPage() {
  const { navigate, t, health } = useAccessibility();

  const go = (route: AppRoute) => {
    navigate(route);
  };

  return (
    <div className="space-y-24 pb-8">
      {/* Hero Section: Asymmetric Split with 16:9 focal photograph */}
      <section
        aria-label="Introduction"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 lg:pt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              {t.hero.tagline}
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.1] font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {t.hero.title}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {t.hero.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => go('/dashboard')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <a
                href="#capabilities"
                className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap"
              >
                {t.hero.secondaryCta}
              </a>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
              Built for TC3 Accessible Everything · Works across desktop, tablet, and mobile
            </p>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <img
                src={HERO_IMAGE_URL}
                alt="Sunlit modern desk with a laptop displaying large high-contrast typography, matte headphones, and a linen notebook"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover min-h-[260px] lg:min-h-[420px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Who it helps & why digital accessibility matters */}
      <section
        aria-labelledby="mission-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start border-t border-b border-slate-200 dark:border-slate-800 py-12">
          <div className="lg:col-span-5 space-y-3">
            <h2
              id="mission-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance"
            >
              Why digital accessibility matters every day
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Essential information—forms, clinic instructions, scholarship notices, lectures, and signage—should never be locked behind small text, missing captions, or dense jargon.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-900 dark:text-white">Visual access</h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Sentence-level text-to-speech, screen-reader alt text, OCR, high contrast, and global text scaling up to 140%.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-900 dark:text-white">Hearing access</h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Large real-time speech captions with timestamps and downloadable transcripts for lectures and conversations.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-900 dark:text-white">Reading &amp; clarity</h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Plain-language rewrites, grounded key-point outlines, dyslexia-friendly font, and adjustable text spacing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities: Asymmetric Bento Layout covering all 5 tools */}
      <section
        id="capabilities"
        aria-labelledby="capabilities-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10"
      >
        <div className="max-w-2xl space-y-3">
          <h2
            id="capabilities-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance"
          >
            Five practical tools connected in one workflow
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Move seamlessly between tools: extract text from a photo, pull out its key deadlines, simplify complex wording, or listen aloud—using real browser APIs and validated server-side AI.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 01. Read Anything — wide */}
          <div
            data-surface="panel"
            className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                01. Text to speech &amp; reader · Browser-native
              </p>
              <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Read Anything
              </h3>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Upload .txt or .md files, dictate text aloud, or paste articles to listen with sentence navigation, reading speed and pitch sliders, focused reader view, and local text sizing.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uses Web SpeechSynthesis · Text stays on your device
              </p>
              <button
                type="button"
                onClick={() => go('/read')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                <span>Open Read Anything</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 02. Live Captions — visual card */}
          <div
            data-surface="panel"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-slate-100 dark:bg-slate-900">
              <img
                src={SPEECH_STUDIO_IMAGE_URL}
                alt="Minimalist matte black studio microphone on a contemporary lecture desk beside an open notebook"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  02. Speech to text · Browser API
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Live Captions
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Real-time microphone captioning with adjustable display sizes, optional timestamps, and one-click transcript export.
                </p>
              </div>
              <button
                type="button"
                onClick={() => go('/captions')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap self-start"
              >
                <span>Open Live Captions</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 03. Image Understanding — visual card */}
          <div
            data-surface="panel"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-slate-100 dark:bg-slate-900">
              <img
                src={SAMPLE_EXHIBIT_IMAGE_URL}
                alt="Modern botanical conservatory walkway with ferns, a wooden bench, and a directional sign reading Tropical House, Cafe, Exit"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  03. AI vision · Server-side Gemini
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Image Understanding
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Alt text, contextual explanations, OCR transcriptions, and honest clarity notes for uploaded photos and signs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => go('/images')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap self-start"
              >
                <span>Open Image Understanding</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 04. Easy Reading */}
          <div
            data-surface="panel"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                04. Plain language · Server-side Gemini
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Easy Reading
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Convert dense policies, clinical notes, or research into clear reading levels with highlighted warnings, original-vs-simplified compare view, and glossaries.
              </p>
            </div>
            <button
              type="button"
              onClick={() => go('/simplify')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap self-start"
            >
              <span>Open Easy Reading</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* 05. Key Reading */}
          <div
            data-surface="panel"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                05. Source-grounded extraction · Gemini
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Key Reading
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Extract headings, key points, exact quoted sentences, explicit dates, and required actions strictly from uploaded or pasted content—nothing invented.
              </p>
            </div>
            <button
              type="button"
              onClick={() => go('/key-reading')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap self-start"
            >
              <span>Open Key Reading</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Honest Transparency Table: Native vs. AI */}
      <section
        aria-labelledby="transparency-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
      >
        <div className="max-w-2xl space-y-2">
          <h2
            id="transparency-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance"
          >
            Transparent about how every tool runs
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Clear visibility into which tools work locally in your browser and which use server-side AI—without fabricated outputs or hidden data retention.
          </p>
        </div>

        <div
          data-surface="panel"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-x-auto"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th scope="col" className="px-6 py-4">Capability</th>
                <th scope="col" className="px-6 py-4">Execution</th>
                <th scope="col" className="px-6 py-4">Requires API Key</th>
                <th scope="col" className="px-6 py-4">Data Handling</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
              <tr>
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">Read Anything (TTS)</td>
                <td className="px-6 py-4">Browser SpeechSynthesis API</td>
                <td className="px-6 py-4">No — free &amp; native</td>
                <td className="px-6 py-4">Processed locally on device</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">Live Captions (STT)</td>
                <td className="px-6 py-4">Browser SpeechRecognition API</td>
                <td className="px-6 py-4">No — browser dependent</td>
                <td className="px-6 py-4">Never stored by ACCESSIFY AI</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">Image Understanding</td>
                <td className="px-6 py-4">Server-side Gemini API</td>
                <td className="px-6 py-4">
                  Yes ({health ? (health.aiConfigured ? 'configured' : 'setup required') : 'checked on server'})
                </td>
                <td className="px-6 py-4">Sent on submit, stateless (store: false)</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">Easy Reading &amp; Key Reading</td>
                <td className="px-6 py-4">Server-side Gemini API</td>
                <td className="px-6 py-4">
                  Yes ({health ? (health.aiConfigured ? 'configured' : 'setup required') : 'checked on server'})
                </td>
                <td className="px-6 py-4">Sent on submit, stateless (store: false)</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">Accessibility Toolkit</td>
                <td className="px-6 py-4">Global CSS &amp; React state</td>
                <td className="px-6 py-4">No — instant &amp; offline</td>
                <td className="px-6 py-4">Saved only in local browser storage</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Quiet Final CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          data-surface="panel"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-10 sm:px-12 sm:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white text-balance">
              Tailor the interface to how you read, hear, and navigate
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Scale text up to 140%, widen line and letter spacing, switch to Atkinson Hyperlegible, enable high contrast, or jump anywhere with Alt keyboard shortcuts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => go('/settings')}
              className="px-5 py-3 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Accessibility Settings
            </button>
            <button
              type="button"
              onClick={() => go('/dashboard')}
              className="px-5 py-3 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.nav.openWorkspace}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
