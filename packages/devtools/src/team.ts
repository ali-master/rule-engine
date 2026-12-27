import { payload } from "./room";
import type { Packet } from "./room";
import type { DevtoolsPlugin } from "./plugins";
import type { Recorder } from "./runtime";
import { z } from "zod";
export interface Collaboration {
  cursors?: boolean;
  endpoint: string;
  token: () => Promise<string> | string;
  publish?: boolean;
}
function channel() {
  let rows: Packet[] = [];
  const listeners = new Set<() => void>();
  return {
    read: () => rows,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    push(items: Packet[]) {
      rows = [...rows, ...items].slice(-500);
      listeners.forEach((fn) => fn());
    },
  };
}
const channels = new WeakMap<
  Recorder["getSnapshot"],
  ReturnType<typeof channel>
>();
export function room(r: Recorder) {
  let ch = channels.get(r.getSnapshot);
  if (!ch) {
    ch = channel();
    channels.set(r.getSnapshot, ch);
  }
  return ch;
}
export async function exchange(
  c: Collaboration,
  after: number,
  data?: Packet["data"],
  signal?: AbortSignal,
) {
  const url = new URL(c.endpoint, location.href);
  if (
    url.origin !== location.origin ||
    (url.protocol !== "https:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  )
    throw new Error("Use a same-origin secure room");
  url.searchParams.set("after", String(after));
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${await c.token()}`,
      "Content-Type": "application/json",
    },
    method: data ? "POST" : "GET",
    body: data ? JSON.stringify(payload.parse(data)) : undefined,
    signal,
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Room rejected request");
  return data
    ? []
    : z
        .array(z.object({ seq: z.int(), by: z.string(), data: payload }))
        .max(500)
        .parse(await response.json());
}
export function collaboration(c: Collaboration): DevtoolsPlugin {
  return {
    id: "usex.team",
    setup({ recorder, onRun, notify }) {
      const ch = room(recorder);
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout>;
      let after = 0;
      async function sync() {
        try {
          const batch = await exchange(c, after, undefined, controller.signal);
          if (batch.length) {
            after = batch.at(-1)!.seq;
            ch.push(batch);
          }
        } catch {
          if (!controller.signal.aborted) notify("Room disconnected");
        }
        if (!controller.signal.aborted) timer = setTimeout(sync, 750);
      }
      void sync();
      if (c.publish)
        onRun((r) => {
          void exchange(
            c,
            0,
            {
              kind: "run",
              id: r.id,
              passed: r.trace.result.isPassed,
              duration: r.duration,
              steps: r.trace.steps.slice(0, 200).map((s) => s.isPassed),
            },
            controller.signal,
          ).catch(() => notify("Cannot publish decision"));
        });
      return () => {
        controller.abort();
        clearTimeout(timer);
      };
    },
  };
}
