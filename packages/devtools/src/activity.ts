import type { Recorder } from "./runtime";
export interface EventMark {
  kind: "Render" | "Action";
  label: string;
  at: number;
  ms: number;
  rule?: string;
}
function createFeed() {
  let rows: EventMark[] = [];
  const listeners = new Set<() => void>();
  return {
    read: () => rows,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    add(event: EventMark) {
      rows = [event, ...rows.slice(0, 249)];
      listeners.forEach((fn) => fn());
    },
  };
}
const feeds = new WeakMap<
  Recorder["getSnapshot"],
  ReturnType<typeof createFeed>
>();
export function activity(r: Recorder) {
  let feed = feeds.get(r.getSnapshot);
  if (!feed) {
    feed = createFeed();
    feeds.set(r.getSnapshot, feed);
  }
  return feed;
}
export function renderAdapter(recorder: Recorder, rule: string) {
  return (name: string, _phase: string, duration: number) => {
    if (
      !recorder.getSnapshot().paused &&
      Number.isFinite(duration) &&
      duration >= 0
    )
      activity(recorder).add({
        kind: "Render",
        label: name.slice(0, 100),
        at: Date.now(),
        ms: duration,
        rule,
      });
  };
}
