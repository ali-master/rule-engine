import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { Code } from "../Explorer";
import { milliseconds } from "../model";
export function stages(r: Run) {
  return [
    { name: "Input", data: r.input ?? "Not captured" },
    {
      name: `Mutation · ${milliseconds(r.mutationMs)} ms`,
      data: r.resolved ?? "Not captured or skipped",
    },
    ...r.facts.map((f) => ({ name: `Fact · ${f.name}`, data: f })),
    ...r.trace.steps.map((s) => ({ name: s.field ?? s.kind, data: s })),
    {
      name: r.error ? "Error" : r.cache === "hit" ? "Cached" : "Decision",
      data: r.error ?? r.trace.result,
    },
  ];
}
export default function Flow({ run }: StudioProps) {
  return run ? (
    <div key={run.key} className="flow">
      {stages(run).map((s, i) => (
        <div key={i} style={{ animationDelay: `${Math.min(i * 45, 500)}ms` }}>
          <Code
            title={`${String(i + 1).padStart(2, "0")}  →  ${s.name}`}
            value={s.data}
          />
        </div>
      ))}
    </div>
  ) : (
    <p>Waiting for execution</p>
  );
}
