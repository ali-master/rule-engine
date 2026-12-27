import { NodeGraph } from "./NodeGraph";
import type { StudioProps } from "./ui";
import type { TraceStep } from "@usex/rule-engine";
import { milliseconds, json, display } from "../model";
import { useState } from "react";
export function lens(step: TraceStep) {
  return {
    path: step.path,
    actual: step.actual,
    operator: step.operator,
    expected: step.expected,
    ms: step.durationMs,
    matched: step.isPassed,
  };
}
export default function Lens({ run }: StudioProps) {
  const [focus, setFocus] = useState(0);
  const list = run?.trace.steps ?? [];
  const s = list[focus] ?? list[0];
  return s ? (
    <div className="scene">
      <NodeGraph
        paths={list.map((x) => x.path)}
        node={(path) => {
          const i = list.findIndex((step) => step.path === path);
          const x = list[i];
          return (
            <button
              key={i}
              style={{ scale: x === s ? 1.12 : 0.9 }}
              onFocus={() => setFocus(i)}
              onPointerEnter={() => setFocus(i)}
              onClick={() => setFocus(i)}
              aria-pressed={x === s}
            >
              {display(x)}
            </button>
          );
        }}
      />
      <div className="beam">
        <strong className={s.isPassed ? "ok" : "warn"}>{display(s)}</strong>
        <code>{milliseconds(s.durationMs)} ms</code>
      </div>
      <pre aria-live="polite">{json(lens(s))}</pre>
    </div>
  ) : (
    <p>Waiting for trace</p>
  );
}
