import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { Code } from "../Explorer";
import { json } from "../model";
import { useState } from "react";
import { download } from "./Share";
export function incident(
  rows: readonly Run[],
  anchor: Run,
  seconds: number,
  linked: boolean,
) {
  const versions = new Map<string, string>();
  return rows
    .filter(
      (r) =>
        Math.abs(r.at - anchor.at) <= seconds * 1000 &&
        (!linked ||
          (!!anchor.correlationId && r.correlationId === anchor.correlationId)),
    )
    .sort((a, b) => a.at - b.at)
    .map((r) => {
      const previous = versions.get(r.id);
      versions.set(r.id, r.revision);
      return {
        key: r.key,
        id: r.id,
        environment: r.environment,
        at: new Date(r.at).toISOString(),
        duration: r.duration,
        revision: r.revision,
        changedFrom: previous !== r.revision ? previous : undefined,
        status: r.error
          ? "Error"
          : r.trace.result.isPassed
            ? "Match"
            : "Fallback",
        failed: r.trace.steps.filter((x) => !x.isPassed).map((x) => x.path),
      };
    });
}
export default function Incident({ state, run }: StudioProps) {
  const [seconds, setSeconds] = useState(60);
  const [linked, setLinked] = useState(false);
  const [summary, setSummary] = useState("");
  if (!run) return <p>Select an anchor decision.</p>;
  const events = incident(state.runs, run, seconds, linked);
  const report = { anchor: run.key, summary, events };
  return (
    <>
      <div className="tools">
        <label>
          ± {seconds} s
          <input
            type="range"
            min={1}
            max={900}
            value={seconds}
            onChange={(e) => setSeconds(+e.target.value)}
          />
        </label>
        <button
          aria-pressed={linked}
          disabled={!run.correlationId}
          onClick={() => setLinked(!linked)}
        >
          Same correlation
        </button>
      </div>
      <div className="scene">
        <small>
          {events.length} events ·{" "}
          {events.filter((x) => x.status === "Error").length} errors
        </small>
        {events.map((x) => (
          <details key={x.key}>
            <summary
              className={
                x.status === "Error" ? "bad" : x.changedFrom ? "warn" : ""
              }
            >
              #{x.key} · {x.id} · {x.status}{" "}
              {x.changedFrom ? " · version change" : ""}
            </summary>
            <pre>{json(x)}</pre>
          </details>
        ))}
      </div>
      <textarea
        aria-label="Investigation summary"
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
      />
      <Code title="Review report" value={report} />
      <button
        className="primary"
        onClick={() => download(json(report), "incident.json")}
      >
        Save incident
      </button>
    </>
  );
}
