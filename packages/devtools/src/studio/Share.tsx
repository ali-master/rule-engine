import { Warning } from "./Privacy";
import { useState } from "react";
import type { Run } from "../runtime";
import { readSession, exportSession } from "../session";
import type { StudioProps } from "./ui";
export function download(data: string | Blob, name: string) {
  const url = URL.createObjectURL(
    typeof data === "string"
      ? new Blob([data], { type: "text/plain;charset=utf-8" })
      : data,
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function share(
  rows: readonly Run[],
  definitions = false,
  inputs = false,
  outputs = false,
) {
  if (!definitions)
    return JSON.stringify(
      {
        summary: rows.map((r, i) => ({
          run: i + 1,
          duration: r.duration,
          error: !!r.error,
          passed: r.trace.result.isPassed,
          steps: r.trace.steps.map(({ kind, durationMs, isPassed }) => ({
            kind,
            durationMs,
            isPassed,
          })),
        })),
      },
      null,
      2,
    );
  const data = exportSession(
    rows.map(
      ({
        id,
        name,
        group,
        key,
        revision,
        rule,
        at,
        instance,
        mode,
        duration,
        mutationMs,
        environment,
        cache,
        facts,
        input,
        resolved,
        trace,
        error,
        overridden,
      }) => ({
        id,
        name,
        group,
        key,
        revision,
        rule,
        at,
        instance,
        mode,
        duration,
        mutationMs,
        environment,
        cache,
        facts,
        input: inputs ? input : undefined,
        resolved: inputs ? resolved : undefined,
        trace: {
          steps: trace.steps.map(({ actual, expected, ...step }) =>
            inputs ? { ...step, actual, expected } : step,
          ),
          result: outputs
            ? trace.result
            : { isPassed: trace.result.isPassed, value: undefined },
        },
        error: error ? "Execution failed" : undefined,
        overridden,
      }),
    ),
  );
  readSession(data);
  return data;
}
export default function Share({ state, run, notify }: StudioProps) {
  const [flags, setFlags] = useState([false, false, false, false]);
  const [data, setData] = useState("");
  return (
    <>
      <div className="tools">
        {[
          "Entire buffer",
          "Rule definitions",
          "Inputs & operands",
          "Outputs",
        ].map((x, i) => (
          <button
            key={x}
            aria-pressed={flags[i]}
            disabled={i > 1 && !flags[1]}
            onClick={() => {
              setData("");
              setFlags(flags.map((v, j) => (i === j ? !v : v)));
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <p>
        {flags[1]
          ? "Importable session includes rule literals, names and identifiers."
          : "Anonymous summary · timings and outcomes only"}
      </p>
      <button
        className="primary"
        disabled={flags[0] ? !state.runs.length : !run}
        onClick={() => {
          try {
            setData(
              share(
                flags[0] ? state.runs : run ? [run] : [],
                flags[1],
                flags[2],
                flags[3],
              ),
            );
          } catch (e) {
            setData("");
            notify(String(e));
          }
        }}
      >
        Prepare preview
      </button>
      {data && (
        <>
          <Warning value={JSON.parse(data)} />
          <pre>{data}</pre>
          <button
            onClick={() =>
              download(data, flags[1] ? "session.json" : "summary.json")
            }
          >
            Save reviewed JSON
          </button>
        </>
      )}
    </>
  );
}
