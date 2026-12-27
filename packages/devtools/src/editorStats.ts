import { checks } from "@usex/rule-engine-testing/browser";
import type { Run } from "./runtime";
export function decoration(line: string, rows: readonly Run[]) {
  const id = line.match(/@rule\s+([\w.:-]+)/)?.[1];
  if (!id) return;
  const calls = rows.filter((x) => x.id === id);
  const last = calls.at(-1);
  if (!last) return;
  const current = calls.filter((x) => x.revision === last.revision);
  const paths = new Set(
    current.flatMap((x) => x.trace.steps.map((s) => s.path)),
  );
  const leaves = last.error ? [] : checks(last.rule).leaves;
  return [
    last.error ? "Error" : last.trace.result.isPassed ? "Matched" : "Fallback",
    `${last.duration.toFixed(2)} ms`,
    `${current.filter((x) => x.error).length} errors`,
    leaves.length
      ? `${leaves.filter((l) => paths.has(l.path)).length}/${
          leaves.length
        } checks`
      : "no checks",
  ].join(" · ");
}
