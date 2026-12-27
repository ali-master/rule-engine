import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { checks } from "@usex/rule-engine-testing/browser";
import { useSyncExternalStore } from "react";
import { activity } from "../activity";
export function reads(r: Run, path: string) {
  return checks(r.rule).leaves.some(
    (x) => x.check.field.replace(/^\$\./, "") === path,
  );
}
export default function StateLinks({ state, recorder, inspect }: StudioProps) {
  const feed = activity(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read).filter(
    (x) => x.kind === "State",
  );
  return (
    <div className="scene">
      <small>{events.length} updates · traceChange</small>
      {events.map((e, i) => (
        <div className="tracks" key={i}>
          <strong>{e.label}</strong>
          {state.runs
            .filter((r) => e.keys?.includes(r.key))
            .map((r) => (
              <button
                key={r.key}
                onClick={() => inspect(r.key)}
                className={reads(r, e.label) ? "ok" : "warn"}
              >
                {r.name} · {reads(r, e.label) ? "reads" : "indirect"}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
