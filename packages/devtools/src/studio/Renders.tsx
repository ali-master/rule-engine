import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useSyncExternalStore } from "react";
import { activity } from "../activity";
import type { EventMark } from "../activity";
export function linkRender(rows: readonly Run[], event: EventMark) {
  return [...rows]
    .reverse()
    .find(
      (r) =>
        r.id === event.rule &&
        r.at <= event.at &&
        r.at + r.duration >= event.at - event.ms - 250,
    );
}
export default function Renders({ state, recorder, inspect }: StudioProps) {
  const feed = activity(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read).filter(
    (x) => x.kind === "Render",
  );
  return (
    <div className="scene">
      <small>{events.length} renders · renderAdapter</small>
      {events.map((event, i) => {
        const r = linkRender(state.runs, event);
        return (
          <button
            key={i}
            className="row"
            disabled={!r}
            onClick={() => r && inspect(r.key)}
          >
            {event.label} · {event.ms.toFixed(2)} ms →{" "}
            {r ? `#${r.key}` : "Unlinked"}
          </button>
        );
      })}
    </div>
  );
}
