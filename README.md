# OneVoice India

**Speak your civic complaint in Kannada, Hindi or English.**
A voice-first, multilingual civic complaint assistant by Vaani Labs, built for the Scaler × Wispr Flow *Build for Bharat* hackathon.

> ⚠️ **Demonstration only.** Complaints are saved in your browser and are **not** sent to any government department. There is no official integration.

## Features
- Three languages: ಕನ್ನಡ (Kannada), हिन्दी (Hindi), English, with the whole interface translated.
- Real browser speech recognition (Web Speech API) in `kn-IN`, `hi-IN` or `en-IN`, and read-aloud (speech synthesis).
- Optional AI complaint understanding (server-side): asks follow-up questions and extracts category, location, duration and other details. Required fields, supported cities and the department are always checked by deterministic rules, not by the AI.
- Editable complaint details, an explicit confirmation step, a demo complaint ID and tracking.
- Works without an AI key: the app says AI is not configured and lets you fill in the complaint manually.

## Tech stack
| Area | Choice |
|---|---|
| Framework | TanStack Start v1 (React 19, SSR, server functions) |
| Build | Vite 8 + Nitro (Node server output for self-hosting) |
| Language | TypeScript |
| Styling | Tailwind CSS v4, Radix/shadcn UI |
| Package manager | Bun (`bun.lock`) |
| Tests | Vitest + Testing Library |
| Storage | Browser localStorage (no database) |
| AI (optional) | Lovable AI Gateway via `@lovable.dev/ai-gateway` (server-side only) |

## Project structure
```
src/
  routes/            index, speak, assistant, complaint, confirm, track pages
  lib/i18n.ts        typed dictionaries for kn / hi / en
  lib/speech.ts      Web Speech recognition + synthesis wrappers
  lib/complaint.ts   categories, departments, validation, confirmation rules
  lib/understanding.ts         AI output post-processing (pure, tested)
  lib/understand.functions.ts  server function (validated input)
  lib/understand.server.ts     AI Gateway call (server only)
  lib/store.tsx      app state persisted to localStorage
  test/              Vitest test suites
```

## Environment variables (all optional)
| Variable | Purpose |
|---|---|
| `LOVABLE_API_KEY` | Enables AI complaint understanding. Without it, manual entry is used. |
| `LOVABLE_AI_GATEWAY_URL` | Gateway URL (default `https://ai.gateway.lovable.dev`). |
| `PORT` / `HOST` | Server port and interface (default `3000` / `0.0.0.0` in Docker). |

Copy `.env.example` to `.env` if you want to set them. Never commit `.env`.

## Run locally (Bun)
```sh
bun install --frozen-lockfile
bun run dev          # development server
bun run test         # run the test suite
NITRO_PRESET=node-server bun run build
node .output/server/index.mjs   # production server on http://localhost:3000
```

## Run with Docker
```sh
docker compose up --build
# open http://localhost:3000
```
Or without Compose:
```sh
docker build -t onevoice-india .
docker run --rm -p 3000:3000 onevoice-india
# with AI enabled:
docker run --rm -p 3000:3000 -e LOVABLE_API_KEY=your_key onevoice-india
```
The image runs the test suite during build, so a failing test stops the build.

## Browser support for voice
Speech recognition works best in Chrome or Edge (desktop and Android). Firefox does not support it; you can type instead. Read-aloud voices depend on the voices installed on the device. The microphone needs `localhost` or HTTPS.

## Limitations
- Demo only: no government submission, and data stays in one browser.
- AI understanding needs a valid `LOVABLE_API_KEY`.
