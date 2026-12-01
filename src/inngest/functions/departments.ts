// The departments: small functions the main workflow invokes or fans out to.
import { NonRetriableError, RetryAfterError, experiment } from "inngest";
import { inngest, EV } from "../client";
import { officeChannel, type OfficeEvent } from "../channels";
import { speak, costOf, resolveKey, isKeyProblem } from "../llm";

type TaskData = { taskId: string; task: string; k?: string };

// Day 3 · invoke  +  retries
// Legal is a flaky dependency. It fails twice, then approves. Because it is
// its own function, its retries never block or restart the main workflow.
export const legalReview = inngest.createFunction(
  { id: "legal-review", retries: 2, triggers: [{ event: EV.legalReview }] },
  async ({ event, step, attempt }) => {
    const { taskId, task, k } = event.data as TaskData;
    const ch = officeChannel({ taskId });
    const send = (ev: OfficeEvent) => inngest.realtime.publish(ch.events, ev); // non-durable on purpose: we want to see every retry
    if (attempt < 2) {
      const said = await speak("lawyer", "legalFail", task, k);
      if (said.tokens) await send({ type: "usage", tokens: said.tokens, cost: said.cost });
      await send({ type: "retry", agent: "lawyer", on: true, label: `RETRY ${attempt + 1}/3` });
      await send({ type: "say", agent: "lawyer", text: said.text });
      await send({ type: "step", id: "legal", label: "Legal review failed, retrying", code: `step.invoke("legal-review") · attempt ${attempt + 2}/3`, status: "retry" });
      throw new RetryAfterError("Lawyer needs a second opinion", "5s"); // default backoff would take minutes
    }
    const ok = await step.run("approve", () => speak("lawyer", "legalOk", task, k));
    await step.realtime.publish("retry-off", ch.events, { type: "retry", agent: "lawyer", on: false });
    await step.realtime.publish("approved", ch.events, { type: "say", agent: "lawyer", text: ok.text });
    if (ok.tokens) await step.realtime.publish("approved-usage", ch.events, { type: "usage", tokens: ok.tokens, cost: ok.cost });
    return { approved: true, cost: ok.cost, chatter: ok.chatter };
  },
);

// Day 2 · fail fast
// HR rejects the wording. Retrying would never change HR's mind, so it throws
// a NonRetriableError: the run fails immediately with 0 retries wasted.
export const hrReview = inngest.createFunction(
  { id: "hr-review", retries: 4, triggers: [{ event: EV.hrReview }] },
  async ({ event, step }) => {
    const { taskId, task, k } = event.data as TaskData;
    const ch = officeChannel({ taskId });
    const verdict = await step.run("review-wording", () => speak("hr", "hr", task, k));
    await step.realtime.publish("verdict", ch.events, { type: "say", agent: "hr", text: verdict.text });
    if (verdict.tokens) await step.realtime.publish("verdict-usage", ch.events, { type: "usage", tokens: verdict.tokens, cost: verdict.cost });
    throw new NonRetriableError(`HR: "${task}" is not inclusive`);
  },
);

// Day 8 · debounce
// Every blockchain idea (from the workflow, or from users mashing the button)
// restarts a 6s window. Only the last one gets pitched.
export const web3Pitch = inngest.createFunction(
  {
    id: "web3-pitch",
    triggers: [{ event: EV.blockchainIdea }],
    debounce: { key: "event.data.taskId", period: "6s" },
  },
  async ({ event, step }) => {
    const { taskId, task, k } = event.data as TaskData;
    const ch = officeChannel({ taskId });
    const pitch = await step.run("web3-pitch-draft", () => speak("web3", "web3", task, k));
    await step.realtime.publish("web3-pitch-say", ch.events, { type: "say", agent: "web3", text: pitch.text });
    if (pitch.tokens) await step.realtime.publish("web3-pitch-usage", ch.events, { type: "usage", tokens: pitch.tokens, cost: pitch.cost });
    await step.realtime.publish("emote", ch.events, { type: "emote", agent: "web3", ch: "!" });
    await step.sleep("cfo-breathes", "2s");
    await step.realtime.publish("cfo-no", ch.events, { type: "say", agent: "cfo", text: "No." });
    await step.realtime.publish("step", ch.events, { type: "step", id: "web3", label: "Blockchain pitches collapsed into one", code: "debounce · many → 1", status: "skip" });
  },
);

// Day 11 · batching
// Every line said in the office is an event. Instead of one DB write per line,
// minutes are archived in batches of up to 20.
export const meetingMinutes = inngest.createFunction(
  {
    id: "meeting-minutes",
    triggers: [{ event: EV.chatMessage }],
    batchEvents: { maxSize: 20, timeout: "5s", key: "event.data.taskId" },
  },
  async ({ events, step }) => {
    const taskId = (events[0].data as { taskId: string }).taskId;
    const ch = officeChannel({ taskId });
    // Swap this for one bulk insert into your DB of choice.
    await step.run("archive-batch", () => ({ archived: events.length }));
    await step.realtime.publish("minutes", ch.events, { type: "minutes", add: events.length });
    await step.realtime.publish("minutes-step", ch.events, { type: "step", id: "minutes", label: "Meeting minutes archived in batches", code: `batchEvents · maxSize 20 · last batch ${events.length}`, status: "ok" });
  },
);

// Day 9 fan-out target · Day 7 throttle · Day 10 priority · Day 6 concurrency
// One announcement becomes 12 reactions. They are throttled (the CFO froze the
// budget), run one at a time per office, and the CEO always goes first.
export const reactToLaunch = inngest.createFunction(
  {
    id: "react-to-launch",
    triggers: [{ event: EV.announcement }],
    concurrency: { key: "event.data.taskId", limit: 1 },
    throttle: { key: "event.data.taskId", limit: 1, period: "2s" },
    priority: { run: "event.data.priority" },
  },
  async ({ event, step }) => {
    const { taskId, task, k, agent } = event.data as TaskData & { agent: string; priority: number };
    const ch = officeChannel({ taskId });
    const said = await step.run("react", () => speak(agent, "react", task, k));
    await step.realtime.publish("say", ch.events, { type: "say", agent, text: said.text, ms: 2600 });
    if (said.tokens) await step.realtime.publish("usage", ch.events, { type: "usage", tokens: said.tokens, cost: said.cost });
    await step.sendEvent("log", { name: EV.chatMessage, data: { taskId, agent, text: said.text } });
  },
);

// Day 12 · agent evals
// An Inngest experiment (group.experiment) A/B tests two judge personas on live
// runs. Each run is served one persona, and the "bureaucracy" score it gives is
// recorded against that variant, so the Inngest experiment view shows which
// judge is harsher.
const JUDGES = {
  deadpan: "You are a deadpan evaluator.",
  "hr-auditor": "You are a ruthless HR compliance auditor who has never smiled.",
} as const;

export const gradeOutput = inngest.createFunction(
  { id: "grade-output", triggers: [{ event: EV.gradeOutput }] },
  async ({ event, step, group }) => {
    const { taskId, task, output, k } = event.data as { taskId: string; task: string; output: string; k?: string };
    const ch = officeChannel({ taskId });

    const judge = (persona: keyof typeof JUDGES) =>
      step.run(`judge-${persona}`, async () => {
        const rk = resolveKey(k);
        if (!rk) return { score: "Bureaucracy 10/10 · Said hi: technically", tokens: 0, cost: 0 };
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "x-api-key": rk.key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
          body: JSON.stringify({
            model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
            max_tokens: 40,
            system: `${JUDGES[persona]} Score the output. Reply exactly as: Bureaucracy N/10 · Did the job: <3 words>`,
            messages: [{ role: "user", content: `Task: "${task}". After 4 days and 12 agents, the output was "${output}".` }],
          }),
        });
        if (!res.ok) {
          if (rk.byok && isKeyProblem(res.status)) return { score: "Bureaucracy 10/10 · Said hi: technically", tokens: 0, cost: 0 };
          throw new Error(`Judge error ${res.status}`);
        }
        const json = (await res.json()) as { content: { text: string }[]; usage?: { input_tokens: number; output_tokens: number } };
        const u = json.usage ?? { input_tokens: 0, output_tokens: 0 };
        return { score: json.content?.[0]?.text?.trim() || "Bureaucracy 10/10", tokens: u.input_tokens + u.output_tokens, cost: costOf(u.input_tokens, u.output_tokens) };
      });

    const { result: graded, variant, experimentRef } = await group.experiment("judge-persona", {
      variants: {
        deadpan: () => judge("deadpan"),
        "hr-auditor": () => judge("hr-auditor"),
      },
      select: experiment.weighted({ deadpan: 50, "hr-auditor": 50 }),
    });

    // Outcome signal: the judge's numeric score, credited to the variant that served this run.
    const n = Number(/(\d+(?:\.\d+)?)\s*\/\s*10/.exec(graded.score)?.[1]);
    if (Number.isFinite(n)) {
      try {
        await inngest.score.experiment({ name: "bureaucracy", value: n, experiment: experimentRef });
      } catch (err) {
        console.warn("score.experiment failed (non-fatal)", err);
      }
    }

    if (graded.tokens) await step.realtime.publish("judge-usage", ch.events, { type: "usage", tokens: graded.tokens, cost: graded.cost });
    return { ...graded, variant };
  },
);
