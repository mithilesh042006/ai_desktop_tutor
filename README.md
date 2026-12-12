# Desktop Tutor

An Electron desktop app that teaches you to use **Visual Studio Code** step by step. You ask a question, it looks at your screen (only if you allow it), plans a short lesson, highlights where to click with an on-screen "Tutor" cursor, and checks your work after each step.

The full design is in [ai_desktop_tutor_supabase_complete_documentation.md](ai_desktop_tutor_supabase_complete_documentation.md).

## Stack

- Electron 45 + electron-vite, React 19, TypeScript, Tailwind CSS 4
- Supabase: Auth (email + password), Postgres with RLS, Edge Functions
- Google Gemini (via the `ai-teaching` Edge Function; the key never reaches the app)

## Setup

```bash
npm install
cp .env.example .env    # fill in the Supabase URL + publishable key
npm run dev
```

Other scripts: `npm run build`, `npm start` (preview the build), `npm run typecheck`.

### Backend (Supabase)

```bash
supabase link --project-ref <project-ref>
supabase db push                                   # applies supabase/migrations
supabase secrets set GEMINI_API_KEY=...            # server-side only
supabase functions deploy ai-teaching
```

Optional function secrets: `GEMINI_MODEL` (default `gemini-3.8-flash`), `DAILY_AI_REQUEST_LIMIT` (default `100`).

## How it works

```
Main window (React)  ──IPC──▶  Electron main  ──▶  Overlay window (click-through, always on top)
      │                          │ screen capture (on demand)
      ▼                          ▼
 Supabase (Auth, Postgres) ◀── ai-teaching Edge Function ──▶ Gemini
```

- **Screenshots** are taken only when a lesson starts or you press *Check my work* / *Show me where*, and only if you ticked the consent box. They are sent to Gemini and never stored.
- **Our own windows are content-protected**, so they don't appear in the screenshots (or in screen recordings or shares).
- **The overlay never takes clicks or focus.** `Ctrl+Shift+H` hides or shows it from anywhere.
- **A step is complete only** after a vision check says so or you confirm it yourself ("I did it"). Every outcome is saved in `step_verifications`.
- **Highlights below 50% confidence are not shown.** The tutor describes the target in words instead.
- **Per-user daily AI limit.** Every model call is logged in `ai_usage`.
- **Voice (push-to-talk):** click *Ask by voice*, speak (up to 60 s), click again. Gemini transcribes the audio, and the text lands in the question box so you can fix it before starting. The mic is on only while the red indicator shows, `Esc` cancels, and audio is never stored. Only the main window may use the microphone; every other permission is denied.
- **Read steps aloud** uses the Windows voices built into the system (offline, no API cost). It's saved in `user_settings.voice_response_enabled`.
- If the mic is blocked, enable *Windows Settings → Privacy & security → Microphone → Let desktop apps access your microphone*.

## Project layout

```
src/main/        Electron main: windows, IPC, capture, encrypted auth storage
src/preload/     The only bridge to the UI (window.tutor)
src/renderer/    React UI (index.html) and overlay (overlay.html)
src/shared/      Types + IPC channel names
supabase/        config.toml, migrations/, functions/ai-teaching/
```
