> **Built for [12 Days of Weird Workflows](https://inngest.link/12-days-miguel)**, the build-a-thon organized by **Inngest** and **CodeTV**.

# Hello, Inc.

**Enterprise-grade hello. Now with SOC 2 and a cooling-off period.**

![Hello, Inc. in action: 12 AI agents take 4 company days to say hi](media/hello-inc.gif)

Hello, Inc. is the world's leading company specialized in one product: **saying hi**. Hand it the order and 12 durable AI agents walk around a pixel-art office for 4 company days, hold a kickoff meeting, sleep on it, send it to Legal (who retries twice), get blocked by HR, wait for a CEO who is at Davos, announce the launch, and finally ship:

> **"Hello."**
> 4 days · 440 messages

Every beat on screen is a real Inngest durable workflow step, streamed to the browser with Inngest Realtime.

## About

This is an entry for **12 Days of Weird Workflows**, the build-a-thon by [Inngest](https://www.inngest.com) and CodeTV. The rules: use all 12 Inngest primitives to do one simple thing in the most complicated way you can make work. The simple thing here is saying hi.

- The order is fixed to *"say hi"* on the server. No visitor text ever reaches an LLM.
- Without an API key the agents speak from canned lines, so the demo is free to run. Visitors can optionally paste their own Anthropic key for real dialogue; it is encrypted before it enters any Inngest event and is never stored in the browser.
- The UI has an **About** button with the same story and the list of primitives.

---

## Play

- **Offline demo:** open `demo/index.html` (or run `npm run demo` to rebuild it). A local simulator plays the same events the workflows publish. Add `?speed=2` to the URL for a faster run.
- **The real thing:** see *Run locally* below.

While a run is going you can:

| Button | What it does | Primitive |
|---|---|---|
| **Approve as CEO** | You are the CEO. Unblocks the run. | `step.waitForEvent` |
| **Pitch blockchain (mash me)** | Every click is a blockchain idea. Only the last one gets pitched. | `debounce` |
| **Fire everyone** | Cancels the run wherever it is, even mid-sleep. | `cancelOn` |

## The 12 primitives

| Day | Primitive | In the office | Code |
|---|---|---|---|
| 1 | Durable steps | Each line and each move is a memoized step. A retry never replays the show, and a failing LLM call only retries that one line. | `functions/company.ts` (`say`, `pub`) |
| 2 | Fail fast | HR rejects the wording with a `NonRetriableError`: 0 retries wasted. The company catches it and rewrites "hi" as "Hello." | `hrReview` |
| 3 | Invoke | Legal is a separate, flaky function. It fails twice and approves on attempt 3 without restarting the main run. | `legalReview` |
| 4 | Wait for event | The run waits for the CEO's approval. Click the button, or the timeout fires and the CEO replies from Davos. | `step.waitForEvent("ceo-approval")` |
| 5 | Sleep and cancel | The team sleeps on it until tomorrow 09:00, then Legal adds a 48-hour cooling-off period. "Fire everyone" cancels the run. | `step.sleep`, `cancelOn` |
| 6 | Concurrency keys | One office per visitor, so a heavy user can't block everyone else. Reactions run one at a time per office. | `concurrency` |
| 7 | Throttling | The CFO caps new companies per minute (LLM budget) and reactions to 1 every 2s. | `throttle` |
| 8 | Debounce | Blockchain ideas collapse into a single pitch after 6s of silence. | `web3Pitch` |
| 9 | Fan-out | One launch announcement becomes 12 reaction events. | `step.sendEvent("announce")` |
| 10 | Priority | The CEO reacts first (600), the intern last (-600). | `reactToLaunch` |
| 11 | Batching | Every line said is an event. Meeting minutes are archived in batches of up to 20. | `meetingMinutes` |
| 12 | Agent evals | An Inngest experiment (`group.experiment`) A/B tests two judge personas and records each one's *"Bureaucracy N/10"* score against its variant with `inngest.score.experiment`. | `gradeOutput` |

## Run locally

```bash
npm install
cp .env.example .env.local      # optional: ANTHROPIC_API_KEY for real LLM dialogue (local only)
npm run dev                     # Next.js on :3000
npm run inngest                 # Inngest Dev Server on :8288, in a second terminal
```

Open http://localhost:3000 and order a hi. The Inngest Dev Server UI at http://localhost:8288 shows every run, step, retry and sleep, which is the second half of the joke.

Without `ANTHROPIC_API_KEY`, agents speak from a canned pool of lines, so the whole thing runs for free. With it, every line is written in character by an LLM. For bring-your-own-key, set `KEY_ENCRYPTION_SECRET` (`openssl rand -base64 32`).

Pacing is set with `COMPANY_DAY` (default `6s`) and `CEO_TIMEOUT` (default `25s`). Set `COMPANY_DAY=1d` if you want the company to actually sleep.

## Deploy

1. Push to GitHub and import the repo in Vercel.
2. Connect Inngest Cloud (Vercel integration, or set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY`) and set `KEY_ENCRYPTION_SECRET`. Do **not** set `ANTHROPIC_API_KEY` on the public site, or you pay for every visitor.
3. Sync the app at `https://<your-app>/api/inngest`.

Set `NEXT_PUBLIC_DEMO_MODE=1` to deploy the simulator only, with no backend.

## How it works

```
Browser (canvas office) ──POST /api/task──▶ inngest.send("office/task.assigned")
        ▲                                            │
        │  Inngest Realtime (office:<taskId>)        ▼
        └──────────── step.realtime.publish ◀── run-the-company
                                                     ├─ step.invoke ▶ legal-review (retries)
                                                     ├─ step.invoke ▶ hr-review (NonRetriableError)
                                                     ├─ step.waitForEvent ◀ office/ceo.approved
                                                     ├─ step.sendEvent ▶ react-to-launch ×12 (throttle, priority)
                                                     └─ step.invoke ▶ grade-output (group.experiment eval)
   office/idea.blockchain ▶ web3-pitch (debounce)
   office/chat.message    ▶ meeting-minutes (batchEvents)
```

- `src/inngest/` holds the workflows, the Realtime channel and the agents' LLM brains.
- `src/game/engine.js` is the office: a zero-dependency Canvas 2D engine with tilemap, BFS pathfinding, sprites, speech bubbles and effects. All art is drawn in code, so there are no third-party assets to license.
- `src/game/ui.js` is the page around it. It takes any transport (Inngest or the simulator) and feeds events into the engine.
- `src/game/simulator.js` is the offline version of the same story.

## License

MIT
