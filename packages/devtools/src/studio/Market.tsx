import type { StudioProps } from "./ui";
import type { Run, Recorder } from "../runtime";
import { useState, createElement } from "react";
import type { ComponentType } from "react";
export function access(rows: readonly Run[], permission: "summary" | "trace") {
  return rows.map((r) => ({
    id: r.id,
    ms: r.duration,
    passed: r.trace.result.isPassed,
    ...(permission === "trace" ? { trace: structuredClone(r.trace) } : {}),
  }));
}
type Report = ComponentType<{ rows: ReturnType<typeof access> }>;
export interface Listing {
  id: string;
  title: string;
  permission: "summary" | "trace";
  load: () => Promise<{ default: Report }>;
}
const installed = new WeakMap<Recorder, Map<string, Report>>();
const builtIn: Listing = {
  id: "usex.recent",
  title: "Recent outcomes",
  permission: "summary",
  load: async () => ({
    default: ({ rows }) => (
      <div className="tracks">
        {rows.slice(-10).map((r, i) => (
          <strong key={i} className={r.passed ? "ok" : "warn"}>
            {r.id} · {r.ms.toFixed(2)} ms
          </strong>
        ))}
      </div>
    ),
  }),
};
export default function Market({
  state,
  options,
  recorder,
  notify,
}: StudioProps) {
  const [modules, setModules] = useState<Map<string, Report>>(
    () => installed.get(recorder) ?? new Map(),
  );
  return (
    <>
      {[builtIn, ...(options.marketplace ?? [])].map((item) => {
        const mod = modules.get(item.id);
        return (
          <div className="scene" key={item.id}>
            <small>{item.permission} access</small>
            <h3>{item.title}</h3>
            <button
              aria-pressed={!!mod}
              onClick={async () => {
                try {
                  const next = new Map(installed.get(recorder));
                  if (mod) next.delete(item.id);
                  else next.set(item.id, (await item.load()).default);
                  installed.set(recorder, next);
                  setModules(next);
                } catch (e) {
                  notify(String(e));
                }
              }}
            >
              {mod ? "Remove" : `Install and allow ${item.permission}`}
            </button>
            {mod &&
              createElement(mod, { rows: access(state.runs, item.permission) })}
          </div>
        );
      })}
    </>
  );
}
