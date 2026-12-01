# Hello, Inc. — context for Claude Code

Entry for Inngest × CodeTV **12 Days of Weird Workflows** build-a-thon.
Rules: use all 12 Inngest primitives to do one simple thing in the most over-engineered (Rube Goldberg) way. Must be deployed + public GitHub repo. Deadline: **Dec 23, 2026**. Winners live on CodeTV Dec 29.

The joke: 12 AI agents in a pixel-art office take 4 company days to turn the task "say hi" into "Hello.".

## Layout

- `src/inngest/` — real backend. `functions/company.ts` (main workflow `run-the-company`), `functions/departments.ts` (legal, hr, web3 debounce, minutes batching, reactions fan-out/throttle/priority, grade-output eval), `channels.ts` (Realtime channel + `OfficeEvent` type), `llm.ts` (agent dialogue via Anthropic API, canned fallback).
- `src/app/` — Next.js App Router: `page.tsx` (mounts the game, subscribes with `useRealtime`), `actions.ts` (realtime token), `api/inngest`, `api/task` (start), `api/action` (approve / pitch / fire).
- `src/game/` — plain JS, zero deps: `engine.js` (canvas office, sprites, BFS pathfinding, bubbles), `ui.js` (page around it, transport-agnostic), `simulator.js` (offline version of the same story), `lines.js` (canned dialogue + reaction priorities).
- `scripts/build-demo.mjs` → `demo/index.html` (offline playable demo, no backend).
- `scripts/build-reel.mjs` → `media/*.html` scenes used to record social GIFs/MP4s (`primitives.html` = LinkedIn 4:5 with the 12-primitives grid).

Every visual beat is an `OfficeEvent` published with `step.realtime.publish`; the browser feeds them to `engine.handle(ev)`. The simulator emits the exact same events.

## Status

- ✅ Game engine, UI, simulator, offline demo: tested end to end in Chrome (approve, CEO timeout, fire-everyone paths).
- ✅ Inngest backend + Next.js app: run locally against the Dev Server (SDK 4.27). One full run takes ~2m45s and exercises all 12 primitives; `cancelOn` ("Fire everyone") is still untested.
  - Day 12 uses the real Agent Evals API: `group.experiment("judge-persona")` + `inngest.score.experiment` in `grade-output`. The Dev Server may not show the experiment view; verify on Inngest Cloud.
- ✅ The task is fixed to "say hi" server-side (`api/task`, `api/action`); no visitor free text reaches the LLM.
- ✅ Optional bring-your-own Anthropic key: sealed with AES-256-GCM (`src/inngest/secret.ts`, `KEY_ENCRYPTION_SECRET`) so only ciphertext enters Inngest events. Production must NOT set `ANTHROPIC_API_KEY` (otherwise the owner pays for visitors without a key).
- ⏳ Not deployed yet (target: Vercel + Inngest Cloud). Realtime on Cloud is untested.

## Commands

```bash
npm install
npm run dev        # Next.js on :3000
npm run inngest    # Inngest Dev Server on :8288 (second terminal)
npm run demo       # rebuild demo/index.html
node scripts/build-reel.mjs   # rebuild media scenes
```

Env (`.env.local`, see `.env.example`): `ANTHROPIC_API_KEY` optional, local only (canned lines without it), `KEY_ENCRYPTION_SECRET` for visitor keys, `COMPANY_DAY` (default `6s`), `CEO_TIMEOUT` (default `25s`), `NEXT_PUBLIC_DEMO_MODE=1` for simulator-only.

## Next steps

1. Deploy to Vercel (env: `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `KEY_ENCRYPTION_SECRET`), sync `https://<app>/api/inngest` in Inngest Cloud.
2. Verify Realtime, the experiment view and "Fire everyone" in production.
3. Update README with the live URL; submit the form (Preview URL, repo URL, pitch) before Dec 23.

## Conventions

- Keep `src/game/*.js` dependency-free (it is inlined into single-file HTML builds).
- New visual effects: add an `OfficeEvent` type in `channels.ts`, handle it in `engine.js`, emit it from both the workflow and `simulator.js`.
- Copy and README in English (audience is English-speaking).
