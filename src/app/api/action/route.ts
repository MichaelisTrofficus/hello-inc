import { NextResponse } from "next/server";
import { inngest, EV } from "../../../inngest/client";
import { officeChannel, type OfficeEvent } from "../../../inngest/channels";

const EVERYONE_BUT_CEO = ["pm", "designer", "marketing", "engineer", "lawyer", "hr", "cfo", "web3", "qa", "security", "intern"];

// Player actions from the office UI.
export async function POST(req: Request) {
  const { taskId, action, task, k } = (await req.json()) as { taskId: string; action: string; task?: string; k?: string };
  if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });
  const ch = officeChannel({ taskId });
  const publish = (ev: OfficeEvent) => inngest.realtime.publish(ch.events, ev);

  if (action === "approve") {
    // Resolves the main workflow's step.waitForEvent
    await inngest.send({ name: EV.ceoApproved, data: { taskId } });
  } else if (action === "pitch") {
    // Each click is one more event into the debounced web3-pitch function
    await inngest.send({ name: EV.blockchainIdea, data: { taskId, task: "say hi", k } });
  } else if (action === "fire") {
    // cancelOn stops the run wherever it is; then we play the exit
    await inngest.send({ name: EV.taskCancelled, data: { taskId } });
    await publish({ type: "step", id: "cancel", label: "Everyone fired. Run cancelled.", code: 'cancelOn: "office/task.cancelled"', status: "fail" });
    await publish({ type: "sleep", agents: EVERYONE_BUT_CEO, on: false });
    await publish({ type: "retry", agent: "lawyer", on: false });
    await publish({ type: "say", agent: "pm", text: "Wait, what?" });
    await publish({ type: "say", agent: "intern", text: "Finally." });
    await publish({ type: "moveMany", agents: EVERYONE_BUT_CEO, to: "exit" });
    await publish({ type: "fired" }); // the UI waits for everyone to walk out
  } else {
    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
