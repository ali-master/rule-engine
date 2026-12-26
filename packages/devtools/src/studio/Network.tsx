import { useSyncExternalStore } from "react";
import { network } from "../network";
import { correlate } from "./Distributed";
import type { StudioProps } from "./ui";
export default function Network({ state, recorder, inspect }: StudioProps) {
  const feed = network(recorder);
  const rows = useSyncExternalStore(feed.subscribe, feed.rows);
  const groups = correlate(state.runs);
  return (
    <>
      {!rows.length && <p>Record a request with tracedFetch.</p>}
      {rows.map((r, i) => (
        <div className="heat" key={i}>
          <code>
            {r.method} {r.path} · {r.status} · {r.ms.toFixed(1)} ms
          </code>
          {groups.get(r.id)?.map((call) => (
            <button key={call.key} onClick={() => inspect(call.key)}>
              {call.name}
            </button>
          ))}
        </div>
      ))}
    </>
  );
}
