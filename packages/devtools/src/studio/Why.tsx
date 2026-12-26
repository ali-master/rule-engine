import { sample, checks } from "@usex/rule-engine-testing/browser";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { simulate, changes } from "../Playground";
import { json } from "../model";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
export async function alternative(rule: RuleType, input: CriteriaObject) {
  if (json(input).includes("[Redacted]"))
    throw new Error("Replace masked values first");
  const raw = json(rule);
  if ((await simulate(raw, json(input))).result.isPassed)
    throw new Error("Already matched");
  const candidates = [];
  for (const {
    check: { field, value },
  } of checks(rule).leaves) {
    if (
      typeof value === "object" ||
      value === undefined ||
      String(value).startsWith("$.")
    )
      continue;
    for (const next of typeof value === "number"
      ? [value, value - 1, value + 1]
      : typeof value === "boolean"
        ? [value, !value]
        : [value]) {
      try {
        const candidate = sample(input, field, next);
        const old = field
          .replace(/^\$\./, "")
          .split(".")
          .reduce((o, k) => o?.[k], input);
        candidates.push({
          candidate,
          distance:
            typeof old === "number" && typeof next === "number"
              ? Math.abs(Number(old) - next)
              : Infinity,
        });
      } catch {
        continue;
      }
    }
    if (candidates.length >= 128) break;
  }
  for (const { candidate } of candidates
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 128)) {
    const trace = await simulate(raw, json(candidate));
    if (trace.result.isPassed)
      return {
        candidate,
        changes: changes(input, candidate),
        result: trace.result,
      };
  }
  throw new Error("No verified single-field edit in this sample");
}
export default function Why({ run }: StudioProps) {
  if (!run) return <p>Select an execution</p>;
  const input = run.resolved ?? run.input;
  return (
    <>
      {run.trace.steps
        .filter((s) => s.kind === "constraint" && !s.isPassed)
        .map((s) => (
          <div key={s.path} className="heat">
            <strong>{s.field}</strong>
            <code>
              {json(s.actual)} · {s.operator} · {json(s.expected)}
            </code>
          </div>
        ))}
      {run.error ? (
        <p>Execution failed · {run.error}</p>
      ) : run.trace.result.isPassed ? (
        <p>This run matched.</p>
      ) : input ? (
        <Job
          label="Find a verified alternative"
          run={() => alternative(run.rule, input)}
        />
      ) : (
        <p>Enable input recording to test alternatives.</p>
      )}
    </>
  );
}
