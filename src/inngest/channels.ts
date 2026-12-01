import { realtime, staticSchema } from "inngest";

// Every visual thing in the office is one of these events.
// The browser feeds them straight into the game engine (src/game/engine.js).
export type OfficeEvent =
  | { type: "say"; agent: string; text: string; ms?: number }
  | { type: "move"; agent: string; to: string }
  | { type: "moveMany"; agents: string[]; to: string }
  | { type: "sleep"; agents: string[]; on: boolean }
  | { type: "retry"; agent: string; on: boolean; label?: string }
  | { type: "emote"; agent: string; ch: string }
  | { type: "chip"; room: string; text: string; color?: string }
  | { type: "sign"; room: string; text: string }
  | { type: "stamp"; room: string; text?: string }
  | { type: "coffee"; n?: number }
  | { type: "clock"; to: "next-morning"; days?: number }
  | { type: "phase"; phase: "ceo-wait" | "running" }
  | { type: "step"; id: string; label: string; code?: string; status: "run" | "ok" | "fail" | "wait" | "retry" | "skip" }
  | { type: "stats"; messages?: number; cost?: number }
  | { type: "usage"; tokens: number; cost: number } // delta: one LLM call
  | { type: "minutes"; add?: number; archived?: number }
  | { type: "confetti" }
  | { type: "done"; output: string; task: string; messages: number; cost: number; score?: string }
  | { type: "fired" };

export const officeChannel = realtime.channel({
  name: ({ taskId }: { taskId: string }) => `office:${taskId}`,
  topics: {
    events: { schema: staticSchema<OfficeEvent>() },
  },
});
