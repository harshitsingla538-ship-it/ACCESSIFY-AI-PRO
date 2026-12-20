# ACCESSIFY AI

**One Digital World. Accessible to Everyone.**

ACCESSIFY AI is a full-stack digital accessibility platform built for the **TC3 – Accessible Everything** problem statement. It helps people with visual impairments, hearing impairments, and reading barriers access digital information through speech, live captions, image descriptions, and plain-language simplification.

---

## What Works Natively vs. What Uses AI

| Feature | How It Works | Requires API Key? | Data Location |
| :--- | :--- | :--- | :--- |
| **Read Anything (Text to Speech)** | Browser `SpeechSynthesis` API | No (free & built into browser) | Stays on your device |
| **Live Captions (Speech to Text)** | Browser `SpeechRecognition` / `webkitSpeechRecognition` | No (browser dependent) | Never stored by ACCESSIFY AI (note: Chrome/Edge route audio to browser vendor speech services) |
| **Image Understanding** | Server-side Google Gemini API (`@google/genai`) | Yes (`GEMINI_API_KEY`) | Sent on submit, stateless (`store: false`), never written to disk |
| **Easy Reading (Text Simplification)** | Server-side Google Gemini API (`@google/genai`) | Yes (`GEMINI_API_KEY`) | Sent on submit, stateless (`store: false`) |
| **Key Reading (Content Extraction)** | Server-side Google Gemini API (`@google/genai`) | Yes (`GEMINI_API_KEY`) | Sent on submit, stateless (`store: false`), grounded in source |
| **Global Accessibility Toolkit** | React state + CSS custom properties + `localStorage` | No (offline ready) | Stored locally in your browser |

ACCESSIFY AI never fabricates AI output. If `GEMINI_API_KEY` is missing or invalid, the AI pages display a clear setup message while all browser-native features remain usable.

---

## Core Features

1. **Home / Landing Page (`/`)**: Clear mission, who ACCESSIFY AI helps, all 5 core tools, transparent native-vs-AI matrix, and quick navigation.
2. **Accessibility Dashboard (`/dashboard`)**: Live quick reading preferences bar (text size, text spacing, contrast, readable font, reduced motion), browser/AI readiness matrix, tool launchers, and local session history.
3. **Read Anything (`/read`)**: Enter/paste text, upload `.txt`/`.md`/`.csv`/`.json` files, dictate aloud, use focused reader view with local text sizing, progress bar, Play/Pause/Resume/Stop, speed (`0.5×–2.0×`) and pitch (`0.5–1.5`), voice selection, sentence jumping, and direct handoffs to Easy Reading and Key Reading.
4. **Live Captions (`/captions`)**: Real-time microphone speech-to-text with explicit permission checks, clear error messages, language selection, caption text sizing (`Standard / Large / XL`), optional timestamps, speak last line, copy, and download `.txt`.
5. **Image Understanding (`/images`)**: Upload or drag-and-drop JPEG/PNG/WebP/GIF images (max 5 MB, signature-verified on server) or try the built-in conservatory sample photo. Returns alt text, full description, contextual explanation, OCR text with direct tool handoffs, key elements, and honest clarity/confidence notes.
6. **Easy Reading (`/simplify`)**: Paste or upload complex text (up to 18,000 characters), dictate aloud, choose difficulty levels (**Plain language**, **Simple summary**, **Beginner friendly**, **Structured guide**), highlight important warnings/dates, toggle Original vs. Simplified compare view, view glossary & limitations note, and retry cleanly on failure.
7. **Key Reading (`/key-reading`)**: Extract logical headings, key points, exact quoted sentences, explicit dates/figures, action items, and source limitations strictly grounded in uploaded or pasted content.
8. **Accessibility Settings (`/settings`)**: Light/Dark theme, font scaling (`90%–140%`), Text & Line Spacing (`Standard / Relaxed / Wide`), High Contrast mode, Atkinson Hyperlegible readable font, Reduced Motion, Enhanced Focus indicators, Interface Language (`English`, `Español`, `Français`, `हिन्दी`), and keyboard shortcuts.
9. **About the Project (`/about`)**: Mission, engineering architecture, technology stack, accessibility features, honest non-certification note, and cost/quota breakdown.
10. **Privacy Information (`/privacy`)**: Plain-language explanation of on-device vs. server-processed data, plus a working **Clear all local data** control.

### Keyboard Shortcuts

- `Alt + 1` — Home
- `Alt + 2` — Dashboard
- `Alt + 3` — Read Anything
- `Alt + 4` — Live Captions
- `Alt + 5` — Image Understanding
- `Alt + 6` — Easy Reading
- `Alt + 7` — Key Reading
- `Alt + 8` — Accessibility Settings
- `Alt + T` — Toggle Light / Dark theme
- `Alt + C` — Toggle High Contrast mode

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Fonts**: Plus Jakarta Sans (display), Public Sans (body), Atkinson Hyperlegible (optional readable mode), IBM Plex Mono (metrics & shortcuts)
- **Backend (Local & Full-Stack Server)**: Express (`server.ts`) running with Vite middleware in development
- **Serverless Deployment (Vercel)**: `api/health.ts`, `api/ai/describe-image.ts`, `api/ai/simplify.ts`, `api/ai/key-reading.ts` reusing shared logic from `server/aiService.ts`
- **AI SDK**: `@google/genai` (server-side only, `gemini-3.5-flash-lite` via `ai.interactions.create`, `store: false`)

---

## Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env`):

```env
GEMINI_API_KEY="your-gemini-api-key"
APP_URL="http://localhost:3000"
```

- `GEMINI_API_KEY` is read **strictly on the server**. It is never prefixed with `VITE_` and never bundled into client code.
- Obtaining a Gemini API key requires a Google AI Studio account. Free-tier keys are subject to usage and rate limits and are not unlimited.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY to .env

# 3. Start full-stack dev server (Express + Vite on http://localhost:3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
```

---

## Deployment on Vercel

This repository includes `vercel.json` and serverless functions under `/api`:

1. Push the repository to GitHub (verify `.env` is ignored).
2. Import the repository in **Vercel**.
3. Framework Preset: **Vite** (`buildCommand: vite build`, `outputDirectory: dist`).
4. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
5. Deploy.

Note: Do not claim GitHub push or Vercel deployment succeeded until verified directly inside your GitHub/Vercel account.

---

## Security Safeguards

- Server-side only AI provider calls (`server/aiService.ts`).
- Strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/gif`) and 5 MB upload cap.
- Text length validation (`15–12,000` characters) and enum validation on modes, levels, and languages.
- Per-IP in-memory sliding-window rate limiting (20 requests/minute) on `/api/ai/*` routes.
- Stateless Gemini API requests (`store: false`).
- Baseline HTTP response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- Note for multi-instance serverless deployments: in-memory rate limits apply per warm instance.

---

## Known Limitations & Budget Notes

- **Live Captions browser support**: `SpeechRecognition` is supported in Chrome, Edge, and Safari, and is unavailable in Firefox.
- **Voice quality**: Text-to-Speech voices vary depending on the user’s OS and browser.
- **AI usage limits**: Image descriptions and text simplification require a valid `GEMINI_API_KEY` and follow provider quotas and rate limits (cannot guarantee unlimited free usage).
- **Budget**: Development, browser-native speech features, GitHub source control, and Vercel Hobby hosting can run at **₹0** within free-tier limits. Paid credits may be needed if AI traffic exceeds free API quotas.

---

## Testing Checklist

1. Run `npm run lint` (TypeScript verification) and `npm run build` (production bundle).
2. Open `/` and confirm all navigation links and responsive mobile menu work.
3. In `/read`, test Play, Pause, Resume, Stop, Speed, Pitch, Voice selection, and clicking individual sentences.
4. In `/captions`, test microphone permission prompt, live transcript output, Clear, Copy, and Download `.txt`.
5. In `/images`, upload a photo (or load the sample conservatory photo), run **Generate description**, and test Copy and Listen aloud.
6. In `/simplify`, load a sample excerpt, switch explanation levels, run **Simplify text**, and verify structured paragraphs, takeaways, and glossary render.
7. In `/settings`, toggle Dark Mode, High Contrast, 125%/140% Font Size, Readable Font, Reduced Motion, Enhanced Focus, and Language—verify each affects the live UI immediately.
8. Verify `/privacy` **Clear all local data** resets preferences and removes local history.
