import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState } from "react";
export function lineage(r: Run, path: string) {
  const value = path
    .split(".")
    .reduce<unknown>(
      (x, k) =>
        x && typeof x === "object" && Object.hasOwn(x, k)
          ? Reflect.get(x, k)
          : undefined,
      r.input,
    );
  if (value == null || typeof value === "object" || value === "[Redacted]")
    return [];
  const hits: string[] = [];
  function walk(x: unknown, p: string) {
    if (x === value) hits.push(p);
    else if (x && typeof x === "object")
      for (const [k, v] of Object.entries(x)) walk(v, `${p}.${k}`);
  }
  walk(r.resolved, "resolved");
  for (const s of r.trace.steps)
    if (s.field?.startsWith("@fact:")) walk(s.actual, s.field);
  walk(r.trace.result, "output");
  return hits;
}
export default function Sensitive({ run, options }: StudioProps) {
  const [path, setPath] = useState(options.privacy?.redact?.[0] ?? "email");
  const hits = run ? lineage(run, path) : [];
  return (
    <>
      <input
        aria-label="Sensitive field path"
        value={path}
        onChange={(e) => setPath(e.target.value)}
      />
      <div className="scene">
        <small>{hits.length} identical visible values</small>
        {hits.map((h, i) => (
          <div className="beam" key={i}>
            <code>{path}</code>
            <strong>{h}</strong>
          </div>
        ))}
        <p>Masked or missing values cannot be linked.</p>
      </div>
    </>
  );
}
