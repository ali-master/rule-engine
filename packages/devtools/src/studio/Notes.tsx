import { useState } from "react";
import type { StudioProps } from "./ui";
export default function Notes({ run, state, recorder, inspect }: StudioProps) {
  const [target, setTarget] = useState("$");
  const paths = ["$", ...new Set(run?.trace.steps.map((s) => s.path))];
  const path = paths.includes(target) ? target : "$";
  return (
    <>
      {run && (
        <>
          <div className="tools">
            {paths.map((p, i) => (
              <button
                key={p}
                aria-pressed={p === path}
                onClick={() => setTarget(p)}
              >
                {i ? p : `Decision #${run.key}`}
              </button>
            ))}
          </div>
          <form
            key={run.key + path}
            onSubmit={(e) => {
              e.preventDefault();
              recorder.annotate(
                run.key,
                path,
                String(new FormData(e.currentTarget).get("note")),
              );
            }}
          >
            <textarea
              aria-label="Note"
              name="note"
              maxLength={2000}
              defaultValue={run.notes?.[path]}
              placeholder="Describe the unexpected decision…"
            />
            <button className="primary">Save note</button>
          </form>
        </>
      )}
      {state.runs.map((r) =>
        Object.entries(r.notes ?? {}).map(([p, note]) => (
          <button
            key={r.key + p}
            className="row"
            onClick={() => inspect(r.key)}
          >
            #{r.key} · {p} · {note}
          </button>
        )),
      )}
    </>
  );
}
