import { NodeGraph } from "./NodeGraph";
import type { StudioProps } from "./ui";
import type { TraceStep, RuleType } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import { simulate } from "../Playground";
import { json } from "../model";
import { useState, useRef, useEffect } from "react";
import { Job } from "./ui";
export function points(rule: RuleType) {
  const { groups, leaves } = checks(rule);
  return [...leaves.map((x) => x.path), ...groups];
}
export default function Breakpoints({ run }: StudioProps) {
  const [armed, setArmed] = useState<string[]>([]);
  const [paused, setPaused] = useState<Readonly<TraceStep>>();
  const resumeRef = useRef<(ok: boolean) => void>(() => {});
  useEffect(() => () => resumeRef.current(false), []);
  if (!run?.input) return <p>Capture input first.</p>;
  const labels = new Map(
    checks(run.rule).leaves.map((x) => [x.path, x.check.field]),
  );
  return (
    <>
      <div className="scene">
        <small>Arm a node · sandbox</small>
        <NodeGraph
          paths={points(run.rule)}
          node={(p) => (
            <button
              key={p}
              title={p}
              aria-label={`Breakpoint ${p}`}
              disabled={!!paused}
              aria-pressed={armed.includes(p)}
              onClick={() =>
                setArmed(
                  armed.includes(p)
                    ? armed.filter((x) => x !== p)
                    : [...armed, p],
                )
              }
            >
              {paused?.path === p ? "▶" : armed.includes(p) ? "●" : "○"}{" "}
              <span>
                {labels.get(p) ?? "Group"}
                <small>{p}</small>
              </span>
            </button>
          )}
        />
      </div>
      {paused && (
        <>
          <pre>{json(paused)}</pre>
          <div className="tools">
            <button onClick={() => resumeRef.current(true)}>Continue</button>
            <button onClick={() => resumeRef.current(false)}>Stop</button>
          </div>
        </>
      )}
      <Job
        label="Start sandbox"
        run={() =>
          simulate(json(run.rule), json(run.input), async (step) => {
            if (armed.includes(step.path)) {
              setPaused(step);
              const ok = await new Promise<boolean>((resolve) => {
                resumeRef.current = resolve;
              });
              setPaused(undefined);
              if (!ok) throw new Error("Stopped");
            }
          })
        }
      />
    </>
  );
}
