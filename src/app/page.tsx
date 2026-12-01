"use client";

import { useEffect, useRef, useState } from "react";
import { useRealtime } from "inngest/react";
import { officeChannel, type OfficeEvent } from "../inngest/channels";
import { getOfficeToken } from "./actions";
// The game is plain JS so it can also ship as a single offline HTML file.
import { mountOffice } from "../game/ui.js";
import { createSimulator } from "../game/simulator.js";

type Listener = (ev: OfficeEvent) => void;

function visitorId() {
  try {
    let id = localStorage.getItem("hello-inc-visitor");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("hello-inc-visitor", id); }
    return id;
  } catch {
    return "anonymous";
  }
}

// Streams one office's events from Inngest Realtime into the game.
function OfficeStream({ taskId, onEvent }: { taskId: string; onEvent: Listener }) {
  const seen = useRef(0);
  const { messages } = useRealtime({
    channel: officeChannel({ taskId }),
    topics: ["events"] as const,
    // Default keeps only the last 100 messages; a run emits far more, and the
    // `seen` cursor below would stall at 100 and drop every later event.
    historyLimit: null,
    // Keep streaming if the tab is in the background (the show must go on).
    pauseOnHidden: false,
    token: () => getOfficeToken(taskId),
  });
  useEffect(() => {
    const all = messages.all;
    for (let i = seen.current; i < all.length; i++) {
      const m = all[i];
      if (m.topic === "events") onEvent(m.data as OfficeEvent);
    }
    seen.current = all.length;
  }, [messages, onEvent]);
  return null;
}

export default function Page() {
  const root = useRef<HTMLDivElement>(null);
  const listeners = useRef(new Set<Listener>());
  const [taskId, setTaskId] = useState<string | null>(null);
  const taskRef = useRef<{ id: string | null; task: string; k?: string }>({ id: null, task: "say hi" });
  const emit = useRef<Listener>((ev) => listeners.current.forEach((l) => l(ev))).current;

  useEffect(() => {
    if (!root.current) return;
    const demo = process.env.NEXT_PUBLIC_DEMO_MODE === "1" || new URLSearchParams(location.search).has("demo");

    const transport = demo
      ? createSimulator()
      : {
          subscribe(cb: Listener) { listeners.current.add(cb); return () => listeners.current.delete(cb); },
          async start(task: string, apiKey?: string) {
            const res = await fetch("/api/task", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ task, visitorId: visitorId(), apiKey: apiKey || undefined }),
            });
            if (!res.ok) {
              const err = (await res.json().catch(() => ({}))) as { error?: string };
              throw new Error(err.error || "Could not reach the company");
            }
            // `k` is the sealed (encrypted) key, safe to hold: only the server can open it.
            const { taskId: id, k } = (await res.json()) as { taskId: string; k?: string };
            taskRef.current = { id, task, k };
            setTaskId(id);
          },
          action(name: string) {
            const { id, task, k } = taskRef.current;
            if (!id) return;
            void fetch("/api/action", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ taskId: id, action: name, task, k }),
            });
          },
        };

    const ui = mountOffice(root.current, transport, {
      mode: demo ? "DEMO · simulated workflows" : "LIVE · Inngest Realtime",
      byok: !demo,
    });
    return () => ui.destroy();
  }, []);

  return (
    <>
      <div ref={root} />
      {taskId && <OfficeStream key={taskId} taskId={taskId} onEvent={emit} />}
    </>
  );
}
