import { useSyncExternalStore, useState, useRef, useEffect } from "react";
import { room, exchange } from "./team";
import type { Collaboration } from "./team";
import type { Recorder } from "./runtime";
import type { Packet } from "./room";
export function peers(
  events: Packet[],
  view: string,
  now: number,
  self: string,
) {
  const map = new Map<string, Extract<Packet["data"], { kind: "cursor" }>>();
  for (const { data, by } of events)
    if (data.kind === "cursor" && data.client !== self) map.set(by, data);
  return [...map].filter(
    ([, x]) => x.view === view && Math.abs(now - x.at) < 5000,
  );
}
export function Cursors({
  recorder,
  config,
  view,
}: {
  recorder: Recorder;
  config: Collaboration;
  view: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [client] = useState(() => crypto.randomUUID());
  const [now, setNow] = useState(Date.now);
  const feed = room(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read);
  useEffect(() => {
    const el = ref.current!.parentElement!;
    let last = 0;
    function move(e: PointerEvent) {
      if (!config.publish || Date.now() - last < 500) return;
      const r = el.getBoundingClientRect();
      last = Date.now();
      void exchange(config, 0, {
        kind: "cursor",
        view,
        at: last,
        client,
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
      }).catch(() => undefined);
    }
    const timer = setInterval(() => setNow(Date.now()), 500);
    el.addEventListener("pointermove", move);
    return () => {
      clearInterval(timer);
      el.removeEventListener("pointermove", move);
    };
  }, [config, view, client]);
  return (
    <span
      ref={ref}
      style={{
        position: "sticky",
        display: "block",
        top: 0,
        height: 0,
        zIndex: 10,
        pointerEvents: "none",
      }}
    >
      {peers(events, view, now, client).map(([name, d]) => (
        <b
          key={name}
          style={{
            position: "absolute",
            left: `${d.x * 100}%`,
            top: d.y * (ref.current?.parentElement?.clientHeight ?? 0),
            background: "#694dd9",
            padding: 5,
            color: "white",
            borderRadius: "0 10px 10px",
          }}
        >
          ↖ {name}
        </b>
      ))}
    </span>
  );
}
