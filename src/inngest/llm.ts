// Agent "brains". With ANTHROPIC_API_KEY set, every line is written by an LLM
// in character. Without it, lines come from the canned pool in src/game/lines.js,
// so the whole app still runs for free.
import { line } from "../game/lines.js";
import { open } from "./secret";

export const PERSONAS: Record<string, string> = {
  pm: "a Product Manager who turns every task into a meeting and says 'align', 'circle back' and 'north star'",
  designer: "a Designer obsessed with brand guidelines, capital letters and moodboards",
  marketing: "a Marketing lead who wants everything to go viral on LinkedIn",
  engineer: "an Engineer who could finish the task in 5 seconds and is quietly dying inside",
  lawyer: "a Lawyer who needs a second opinion on everything, including the word 'hi'",
  hr: "an HR manager who finds every wording problematic",
  cfo: "a CFO who counts the cost of every sentence",
  web3: "a Web3 Advisor who wants to put everything on-chain",
  qa: "a QA engineer who finds edge cases in two-letter words",
  security: "a Security lead who wants to threat-model everything",
  intern: "an exhausted Intern who already did the task on day 1 and nobody noticed",
  ceo: "a CEO who is always at Davos and takes credit for everything",
};

const SITUATIONS: Record<string, string> = {
  received: "A new task just arrived.",
  kickoff: "You're in the kickoff meeting about the task.",
  sleep: "The meeting is ending without a decision.",
  web3: "You're pitching (or reacting to) a blockchain idea for the task.",
  legalFail: "You're reviewing the task and you're not sure. You need more time.",
  legalOk: "You finally approve the task, reluctantly.",
  hr: "You reject the wording of the task as not inclusive. Suggest 'hello'.",
  rewrite: "The task wording was changed to 'Hello.' after HR rejected it.",
  ceoWait: "Everyone is waiting for the CEO's approval.",
  ceoApproved: "You just approved the task in person.",
  ceoTimeout: "You're replying from Davos with an out-of-office message.",
  react: "The team just shipped the word 'Hello.' after days of work. React.",
};

export type Spoken = { text: string; cost: number; chatter: number; tokens: number };

// USD per call, from the token counts the API returns (Haiku-class rates: $1 in / $5 out per 1M).
export const costOf = (inT: number, outT: number) => (inT * 1 + outT * 5) / 1_000_000;

// Which Anthropic key to use: the visitor's own (sealed in the event), else the server's, else none (canned).
export function resolveKey(sealed?: string): { key: string; byok: boolean } | null {
  if (sealed) {
    const key = open(sealed);
    if (key) return { key, byok: true };
  }
  const key = process.env.ANTHROPIC_API_KEY;
  return key ? { key, byok: false } : null;
}

// A visitor's own key that is invalid or out of credit must not stall the run: fall back to canned lines.
export const isKeyProblem = (status: number) => [400, 401, 402, 403].includes(status);

export async function speak(agent: string, section: string, task: string, sealedKey?: string): Promise<Spoken> {
  const chatter = 6 + Math.floor(Math.random() * 14); // messages agents send off-screen
  const canned = { text: line(section, agent, task), cost: 0, chatter, tokens: 0 };
  const k = resolveKey(sealedKey);
  if (!k) return canned;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": k.key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
      max_tokens: 60,
      system:
        `You are ${PERSONAS[agent] ?? "an employee"} at Hello, Inc., an absurdly bureaucratic company of AI agents. ` +
        "Reply with ONE short line of dialogue, max 14 words, in character, funny, no quotes, no emojis, no hashtags.",
      messages: [{ role: "user", content: `Task: "${task}". Situation: ${SITUATIONS[section] ?? section}` }],
    }),
  });
  // Throwing lets step.run retry it: a flaky LLM never kills the run.
  if (!res.ok) {
    if (k.byok && isKeyProblem(res.status)) return canned;
    throw new Error(`LLM error ${res.status}`);
  }
  const json = (await res.json()) as { content: { text: string }[]; usage?: { input_tokens: number; output_tokens: number } };
  const text = json.content?.[0]?.text?.trim().replace(/^"|"$/g, "") || "...";
  const u = json.usage ?? { input_tokens: 0, output_tokens: 0 };
  return { text, cost: costOf(u.input_tokens, u.output_tokens), chatter, tokens: u.input_tokens + u.output_tokens };
}
