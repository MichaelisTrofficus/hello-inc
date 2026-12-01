import { NextResponse } from "next/server";
import { inngest, EV } from "../../../inngest/client";
import { byokEnabled, looksLikeAnthropicKey, seal } from "../../../inngest/secret";

// Assign a task to the company. Starts the main workflow.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { task?: string; visitorId?: string; apiKey?: string };
  // Hello, Inc. does exactly one thing. The task is fixed server-side: no free text reaches the LLM.
  const task = "say hi";
  const visitorId = String(body.visitorId || "anonymous").slice(0, 64);
  const taskId = crypto.randomUUID();

  // Optional bring-your-own-key: sealed here, so only ciphertext ever enters Inngest events.
  let k: string | undefined;
  if (body.apiKey) {
    if (!byokEnabled()) return NextResponse.json({ error: "Bring-your-own-key is not enabled on this server" }, { status: 400 });
    if (!looksLikeAnthropicKey(body.apiKey)) return NextResponse.json({ error: "That does not look like an Anthropic API key (sk-ant-...)" }, { status: 400 });
    k = seal(body.apiKey);
  }

  await inngest.send({ name: EV.taskAssigned, data: { taskId, task, visitorId, k } });
  return NextResponse.json({ taskId, k });
}
