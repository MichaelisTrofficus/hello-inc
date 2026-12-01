// The main workflow: 12 AI agents take a trivial task and drown it in process.
// Every visual beat in the office is published over Inngest Realtime.
import { inngest, EV } from "../client";
import { officeChannel, type OfficeEvent } from "../channels";
import { speak } from "../llm";
import { legalReview, hrReview, gradeOutput } from "./departments";
import { REACTION_PRIORITY } from "../../game/lines.js";

const MEETING = ["pm", "designer", "marketing", "engineer", "cfo", "qa", "security", "web3"];
const EVERYONE = ["pm", "designer", "marketing", "engineer", "lawyer", "hr", "cfo", "web3", "qa", "security", "intern", "ceo"];

export const runTheCompany = inngest.createFunction(
  {
    id: "run-the-company",
    triggers: [{ event: EV.taskAssigned }],
    // Day 6 · concurrency keys: one office per visitor, so one heavy user can't block everyone else.
    concurrency: { key: "event.data.visitorId", limit: 1 },
    // Day 7 · throttling: the CFO caps how many companies can start per minute (LLM budget).
    throttle: { limit: 20, period: "1m" },
    // Day 5 · cancel: "Fire everyone" cancels the run wherever it is, even mid-sleep.
    cancelOn: [{ event: EV.taskCancelled, match: "data.taskId" }],
    retries: 3,
  },
  async ({ event, step }) => {
    const { taskId, task, k } = event.data as { taskId: string; task: string; visitorId: string; k?: string };
    const ch = officeChannel({ taskId });
    let messages = 0;
    let cost = 0;

    // Day 1 · durable steps: each publish is a memoized step, so a retry never replays the show.
    const pub = (id: string, ev: OfficeEvent) => step.realtime.publish(id, ch.events, ev);
    const pause = (id: string, d: string) => step.sleep(id, d); // walking time, durably

    const say = async (id: string, agent: string, section: string, ms?: number) => {
      // If the LLM call fails, step.run retries just this line, not the whole company.
      const s = await step.run(`think-${id}`, () => speak(agent, section, task, k));
      messages += s.chatter;
      cost += s.cost;
      await pub(`say-${id}`, { type: "say", agent, text: s.text, ms });
      await pub(`stats-${id}`, { type: "stats", messages, cost });
      if (s.tokens) await pub(`usage-${id}`, { type: "usage", tokens: s.tokens, cost: s.cost });
      await step.sendEvent(`log-${id}`, { name: EV.chatMessage, data: { taskId, agent, text: s.text } });
    };

    // ---------- the task arrives ----------
    await pub("s-receive", { type: "step", id: "receive", label: `Task received: "${task}"`, code: 'inngest.send("office/task.assigned")', status: "ok" });
    await say("received-pm", "pm", "received");
    await pause("p0", "2s");
    await say("received-intern", "intern", "received");
    await pub("coffee-0", { type: "coffee" });

    // ---------- kickoff meeting ----------
    await pub("s-kickoff", { type: "step", id: "kickoff", label: "Kickoff meeting", code: 'step.run("kickoff") × 7', status: "run" });
    await pub("go-meeting", { type: "moveMany", agents: MEETING, to: "meeting" });
    await pub("chip-meeting", { type: "chip", room: "meeting", text: "step.run · kickoff" });
    await pub("chip-intern", { type: "chip", room: "intern", text: "priority: lowest", color: "#a3a9bd" });
    await pause("walk-meeting", "4s");
    for (const a of ["pm", "designer", "marketing", "engineer", "cfo", "qa", "security"]) {
      await say(`kickoff-${a}`, a, "kickoff");
      if (a === "marketing") {
        // Day 8 · debounce: three ideas in a row, the Web3 advisor will pitch once.
        await step.sendEvent("ideas", [1, 2, 3].map(() => ({ name: EV.blockchainIdea, data: { taskId, task, k } })));
        await pub("s-web3", { type: "step", id: "web3", label: "Web3 advisor wants to pitch", code: "debounce · waiting for silence", status: "wait" });
      }
      await pause(`gap-${a}`, "2s");
    }
    await pub("s-kickoff-ok", { type: "step", id: "kickoff", label: "Kickoff meeting", code: 'step.run("kickoff") × 7 · memoized', status: "ok" });

    // ---------- Day 5 · sleep: everyone sleeps on it ----------
    await say("sleep-pm", "pm", "sleep");
    await pub("s-sleep", { type: "step", id: "sleep", label: "Sleeping on it until tomorrow 09:00", code: 'step.sleep("sleep-on-it", "1d")', status: "wait" });
    await pub("zzz-on", { type: "sleep", agents: MEETING, on: true });
    await pub("chip-sleep", { type: "chip", room: "meeting", text: "step.sleep · until 09:00" });
    await step.sleep("sleep-on-it", process.env.COMPANY_DAY || "6s"); // set COMPANY_DAY=1d for the real thing
    await pub("clock-1", { type: "clock", to: "next-morning" });
    await pub("zzz-off", { type: "sleep", agents: MEETING, on: false });
    await pub("chip-sleep-off", { type: "chip", room: "meeting", text: "" });
    await pub("s-sleep-ok", { type: "step", id: "sleep", label: "Woke up. Nothing happened overnight.", code: 'step.sleep("sleep-on-it", "1d") · resumed', status: "ok" });

    // ---------- Day 3 · invoke: legal review (flaky, retries on its own) ----------
    await pub("s-legal", { type: "step", id: "legal", label: "Legal review", code: 'step.invoke("legal-review")', status: "run" });
    await pub("pm-legal", { type: "move", agent: "pm", to: "legal" });
    await pub("chip-legal", { type: "chip", room: "legal", text: "step.invoke · legal-review" });
    await pause("walk-legal", "3s");
    const legal = await step.invoke("legal-review", { function: legalReview, data: { taskId, task, k } });
    await pub("legal-retry-off", { type: "retry", agent: "lawyer", on: false }); // clear the RETRY badge once Legal is done
    cost += legal.cost;
    messages += legal.chatter;
    await pub("s-legal-ok", { type: "step", id: "legal", label: "Legal approved (eventually)", code: 'step.invoke("legal-review") · ok on attempt 3', status: "ok" });
    await pub("cooling-say", { type: "say", agent: "lawyer", text: "Mandatory 48-hour cooling-off period. Nobody move." });
    await pub("s-cooling", { type: "step", id: "cooling", label: "Legal cooling-off period", code: 'step.sleep("cooling-off", "48h")', status: "wait" });
    await pub("chip-cooling", { type: "chip", room: "legal", text: "step.sleep · 48h" });
    await pub("cool-zzz", { type: "sleep", agents: ["lawyer", "pm"], on: true });
    await step.sleep("cooling-off", process.env.COMPANY_DAY || "6s");
    await pub("clock-2", { type: "clock", to: "next-morning", days: 2 });
    await pub("cool-zzz-off", { type: "sleep", agents: ["lawyer", "pm"], on: false });
    await pub("s-cooling-ok", { type: "step", id: "cooling", label: "Cooled off. Two days later.", code: 'step.sleep("cooling-off", "48h") · resumed', status: "ok" });
    await pub("chip-legal-off", { type: "chip", room: "legal", text: "" });

    // ---------- Day 2 · fail fast: HR throws a NonRetriableError ----------
    await pub("s-hr", { type: "step", id: "hr", label: "HR review", code: 'step.invoke("hr-review")', status: "run" });
    await pub("pm-hr", { type: "move", agent: "pm", to: "hr" });
    await pause("walk-hr", "4s");
    let output = task;
    try {
      await step.invoke("hr-review", { function: hrReview, data: { taskId, task, k } });
    } catch {
      await pub("stamp", { type: "stamp", room: "hr", text: "BLOCKED" });
      await pub("chip-hr", { type: "chip", room: "hr", text: "NonRetriableError", color: "#ef5a5a" });
      await pub("s-hr-fail", { type: "step", id: "hr", label: "HR: wording not inclusive", code: "NonRetriableError · 0 retries wasted", status: "fail" });
      await pause("stamp-sinks-in", "3s");
      await pub("designer-hr", { type: "move", agent: "designer", to: "hr" });
      await pause("walk-designer", "3s");
      await say("rewrite-designer", "designer", "rewrite");
      output = await step.run("rewrite-copy", () => "Hello.");
      await pub("s-rewrite", { type: "step", id: "rewrite", label: `Rewritten as "${output}"`, code: 'step.run("rewrite-copy")', status: "ok" });
      await say("rewrite-intern", "intern", "rewrite");
      await pub("coffee-1", { type: "coffee" });
      await pub("chip-hr-off", { type: "chip", room: "hr", text: "" });
    }

    // ---------- Day 4 · waitForEvent: you are the CEO ----------
    await pub("s-ceo", { type: "step", id: "ceo", label: "Waiting for CEO sign-off", code: 'step.waitForEvent("office/ceo.approved", { timeout: "2d" })', status: "wait" });
    await pub("chip-ceo", { type: "chip", room: "ceo", text: "waitForEvent · ceo.approved" });
    await pub("go-ceo", { type: "moveMany", agents: ["pm", "designer"], to: "ceo" });
    await pause("walk-ceo", "3s");
    await say("ceo-wait-pm", "pm", "ceoWait");
    // Enable the Approve button only once the wait is registered: both steps are planned
    // together, so a click can never land before waitForEvent is listening (it would be lost).
    const [approval] = await Promise.all([
      step.waitForEvent("ceo-approval", {
        event: EV.ceoApproved,
        match: "data.taskId",
        timeout: process.env.CEO_TIMEOUT || "25s",
      }),
      pub("phase-wait", { type: "phase", phase: "ceo-wait" }),
    ]);
    const approved = approval !== null;
    await pub("phase-run", { type: "phase", phase: "running" });
    await pub("ceo-sign", { type: "sign", room: "ceo", text: approved ? "BACK!" : "STILL AT DAVOS" });
    await pub("ceo-enters", { type: "move", agent: "ceo", to: "enter" });
    await pause("ceo-walks-in", "4s");
    await say("ceo-verdict", "ceo", approved ? "ceoApproved" : "ceoTimeout");
    await pub("s-ceo-ok", { type: "step", id: "ceo", label: approved ? "CEO approved (it was you)" : "CEO auto-approved from Davos", code: approved ? "waitForEvent → event received" : "waitForEvent → timeout (null)", status: "ok" });
    await pub("chip-ceo-off", { type: "chip", room: "ceo", text: "" });

    // ---------- Day 9 · fan-out: one announcement, 12 reactions ----------
    await pub("party", { type: "moveMany", agents: EVERYONE, to: "open" });
    await pub("chip-open", { type: "chip", room: "open", text: "throttle 1/2s · priority" });
    await pause("walk-party", "5s");
    await step.sendEvent(
      "announce",
      EVERYONE.map((agent) => ({
        name: EV.announcement,
        data: { taskId, task, k, agent, priority: (REACTION_PRIORITY as Record<string, number>)[agent] ?? 0 },
      })),
    );
    await pub("s-announce", { type: "step", id: "announce", label: "Launch announcement to all 12 agents", code: 'step.sendEvent("announce", 12 events)', status: "ok" });
    await pub("s-react", { type: "step", id: "reactions", label: "Reactions, highest priority first", code: "throttle 1/2s · priority: ceo 600 … intern -600", status: "run" });
    await pause("let-reactions-land", "26s");
    await pub("s-react-ok", { type: "step", id: "reactions", label: "Everyone reacted (the intern last)", code: "throttle · priority · concurrency 1", status: "ok" });

    // ---------- Day 12 · agent evals ----------
    await pub("s-eval", { type: "step", id: "eval", label: "Grading the output", code: 'step.invoke("grade-output")', status: "run" });
    const grade = await step.invoke("grade-output", { function: gradeOutput, data: { taskId, task, output, k } });
    await pub("s-eval-ok", { type: "step", id: "eval", label: `Eval: ${grade.score}`, code: `group.experiment · judge: ${grade.variant}`, status: "ok" });

    await pub("chip-open-off", { type: "chip", room: "open", text: "" });
    await pub("confetti", { type: "confetti" });
    await pub("done", { type: "done", output, task, messages, cost, score: grade.score });
    return { output, messages, cost, score: grade.score };
  },
);
