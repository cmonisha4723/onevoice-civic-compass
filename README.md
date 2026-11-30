# OneVoice India

**Speak your civic complaint in Kannada, Hindi or English.**
A voice-first, multilingual civic complaint assistant by Vaani Labs, built for the Scaler × Wispr Flow *Build for Bharat* hackathon.

> ⚠️ **Demonstration only.** Complaints are saved in your browser and are **not** sent to any government department. There is no official integration.

## Demo Video

🎬 **Watch OneVoice India:** https://youtu.be/ePQP_w-6LU4

A demonstration of our multilingual, voice-first civic complaint assistant, supporting Kannada, Hindi and English.

Built by **Vaani Labs** for the **Scaler × Wispr Flow Build for Bharat Hackathon 2026**.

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

No `.env` file or AI credentials are required. For optional AI, copy `.env.example` to `.env` and supply a valid key. Compose reads this file automatically; direct Node execution needs exported environment variables or `node --env-file=.env`. Never commit `.env` or put keys in browser code.

## Run locally (Bun)
```sh
bun install --frozen-lockfile
bun run dev          # development server
bun run test         # run the test suite
NITRO_PRESET=node-server bun run build
PORT=3000 HOST=0.0.0.0 node .output/server/index.mjs
# production server on http://localhost:3000; Node.js 22 required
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
# with AI enabled (export LOVABLE_API_KEY securely first):
docker run --rm -p 3000:3000 -e LOVABLE_API_KEY onevoice-india
```
The image runs the test suite during build, so a failing test stops the build.
The build also checks that `.output/server/index.mjs` exists. Runtime uses Node.js 22 slim as a non-root user; no compiler or source checkout is needed in the final image. Compose uses `unless-stopped` and has no mandatory `env_file`.

Stop Compose with `docker compose down`. Use `docker compose up --build -d` to run in the background.

## GitHub submission
Commit the application source, `public/`, configuration files, `package.json`, `bun.lock`, `bunfig.toml`, `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.env.example` and this README. Do not commit dependencies, generated build output, caches or real credentials. Connect the existing project to your GitHub repository using Lovable's GitHub connection, or push your local checkout to a repository you own. Supply the repository and demo links requested by the hackathon; verify any additional Round 2 requirements against its official instructions.

## Browser support for voice
Speech recognition works best in Chrome or Edge (desktop and Android). Firefox does not support it; you can type instead. Read-aloud voices depend on the voices installed on the device. The microphone needs `localhost` or HTTPS.

## Limitations
- Demo only: no government submission, and data stays in one browser.
- AI understanding needs a valid `LOVABLE_API_KEY`.

## Verification results
- Clean temporary checkout: `bun install --frozen-lockfile` succeeded with Bun 1.4.4. No dependencies were added or changed.
- Existing test suite: **30 tests passed across 4 files**.
- Standalone production build: `NITRO_PRESET=node-server bun run build` succeeded outside Lovable's sandbox environment and produced `.output/server/index.mjs`.
- Node 22 server: started on `0.0.0.0:3000` with no `.env` file and both AI environment variables unset. The actual OneVoice India homepage returned HTTP 200.
- Chromium production checks: English, Kannada and Hindi language selection persisted after reload. In each language, submitting typed text showed the honest AI-not-configured message, manual details entry worked, unchecked confirmation blocked registration, a demo reference was created, and tracking found the complaint after a fresh lookup and reload. No browser runtime errors occurred.
- Docker verification: `docker compose up --build` completed successfully using Docker Engine on Ubuntu 24.04 under WSL2.
- All 30 automated tests across 4 test files passed during the Docker image build.
- Production build completed and `.output/server/index.mjs` was verified.
- The Node.js 22 slim runtime container started successfully and listened on port 3000.
- `curl -I http://localhost:3000` returned HTTP 200, and the application homepage opened successfully in the browser.
- `docker compose config -q` completed without errors.
- These checks verify the local Docker deployment. Actual microphone recognition and device-dependent text-to-speech voices should still be tested on target devices.
- `.gitignore` excludes `.env`, environment variants, dependencies, output and caches. `.env.example` is the intended environment template in Git. Docker also excludes local settings and secrets from its build context.

Files prepared: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.env.example`, `README.md` and `.gitignore`. Architecture notes are in `AGENTS.md`. Application source, translations, speech code and dependencies were not changed during the Docker verification.
