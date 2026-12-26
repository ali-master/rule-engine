import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
export function providers(r: Run, links: Record<string, string[]> = {}) {
  const names = new Set(r.facts.map((f) => f.name));
  const failed =
    r.error && r.checking?.field.startsWith("@fact:")
      ? r.checking.field.slice(6)
      : undefined;
  if (failed) names.add(failed);
  return [...names].map((name) => {
    const events = r.facts.filter((f) => f.name === name);
    const paths = r.trace.steps
      .filter((s) => s.field === `@fact:${name}`)
      .map((s) => s.path);
    return {
      name,
      dependencies: links[name] ?? [],
      paths,
      calls: events.length,
      reused: Math.max(0, paths.length - events.length),
      ms: events.reduce((a, f) => a + f.durationMs, 0),
      error: name === failed ? r.error : undefined,
    };
  });
}
export default function Facts({ run, options }: StudioProps) {
  const rows = run ? providers(run, options.factDependencies) : [];
  return rows.length ? (
    <>
      {rows.map((r) => (
        <Code
          key={r.name}
          title={`${r.name} · ${r.ms.toFixed(2)} ms · ${r.reused} reused`}
          value={r}
        />
      ))}
    </>
  ) : (
    <p>No provider calls recorded for this execution.</p>
  );
}
