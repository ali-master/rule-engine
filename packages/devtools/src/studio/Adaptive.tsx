import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState } from "react";
import Desk from "./Desk";
import type { Preset } from "../workspace";
export function workload(rows: readonly Run[], ms: number): Preset {
  const last = rows.slice(-5);
  if (last.some((r) => r.error)) return "debugging";
  if (last.some((r) => r.duration > ms)) return "performance";
  return last.some((r) => r.mode === "trace") ? "testing" : "monitoring";
}
export default function Adaptive(props: StudioProps) {
  const [locked, setLocked] = useState<Preset>();
  const preset =
    locked ??
    workload(props.state.runs, props.options.performance?.slowThreshold ?? 10);
  return (
    <>
      <div className="tools">
        <button aria-pressed={!locked} onClick={() => setLocked(undefined)}>
          Follow workload
        </button>
        <button aria-pressed={!!locked} onClick={() => setLocked(preset)}>
          Lock · {preset}
        </button>
        <button onClick={() => setLocked("authoring")}>Author</button>
      </div>
      <Desk
        key={preset}
        {...props}
        options={{
          ...props.options,
          workspace: { ...props.options.workspace, preset },
        }}
      />
    </>
  );
}
