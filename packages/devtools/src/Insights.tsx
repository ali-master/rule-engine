import { dependencies, coverageMap } from "@usex/rule-engine-visualizer";
import { RuleEngine, detectConflicts } from "@usex/rule-engine";
import {
  sample,
  checks,
  boundaryInputs,
} from "@usex/rule-engine-testing/browser";
import type { Snapshot, Run, Policy } from "./runtime";
import { fingerprint } from "./runtime";
import { Code } from "./Explorer";
export function testSource(run: Run, framework: "vitest" | "@jest/globals") {
  if (!run.input || run.error) return;
  return `import { it, expect } from "${
    framework
  }";\nimport { RuleEngine, type RuleType } from "@usex/rule-engine";\n\nit(${JSON.stringify(
    run.name,
  )}, async () => {\n  const rule = JSON.parse(${JSON.stringify(
    JSON.stringify(run.rule),
  )}) as RuleType;\n  const input = JSON.parse(${JSON.stringify(
    JSON.stringify(run.input),
  )});\n  const result = await RuleEngine.evaluate(rule, input);\n  expect(result.isPassed).toBe(${
    run.trace.result.isPassed
  });\n});`;
}
export function analyze(state: Snapshot, p: Policy) {
  const runs = state.runs.filter(
    (r) => r.id === p.id && r.revision === p.revision && !r.error,
  );
  const used = new Set(state.runs.map((r) => r.id));
  const hits = new Map<string, number>();
  const ops = new Set<string>();
  const inputs = new Set<string>();
  let repeats = 0;
  for (const r of runs) {
    if (r.input) {
      const key = fingerprint(r.input);
      if (inputs.has(key)) repeats++;
      inputs.add(key);
    }
    for (const step of r.trace.steps) {
      hits.set(step.path, (hits.get(step.path) ?? 0) + 1);
      if (step.kind === "constraint" && step.operator) ops.add(step.operator);
    }
  }
  const coverage = coverageMap(
    p.rule,
    runs.map((r) => r.trace),
  );
  const fields = dependencies(
    Object.fromEntries(
      state.policies
        .filter((v) => RuleEngine.validate(v.rule).isValid)
        .map((v) => [v.id, v.rule]),
    ),
  );
  return {
    coverage,
    hits,
    repeats,
    fields,
    ops,
    executions: runs.length,
    unused: state.policies.filter((v) => !used.has(v.id)).map((v) => v.name),
    duplicates: state.policies
      .filter((v) => v.id !== p.id && v.revision === p.revision)
      .map((v) => v.name),
  };
}
export function Insights({
  state,
  policy: p,
  run,
}: {
  state: Snapshot;
  policy: Policy;
  run?: Run;
}) {
  const validation = RuleEngine.validate(p.rule);
  if (!validation.isValid)
    return <Code value={validation} title="Validation issues" />;
  const {
    coverage,
    hits,
    repeats,
    fields,
    ops,
    executions,
    unused,
    duplicates,
  } = analyze(state, p);
  const { leaves } = checks(p.rule);
  const missing = leaves.filter(({ path }) => !hits.has(path));
  const incomplete = [...coverage.values()].filter(
    (x) => x.tone !== "cool",
  ).length;
  const conflicts = detectConflicts(p.rule);
  function candidates() {
    try {
      const seed = run?.input ?? {};
      return [
        ...boundaryInputs(p.rule, seed),
        ...leaves.flatMap(({ check, path }) =>
          typeof check.value === "boolean"
            ? [true, false].map((value) => ({
                path,
                value,
                input: sample(seed, check.field, value),
              }))
            : [],
        ),
      ];
    } catch (e) {
      return String(e);
    }
  }
  return (
    <>
      <h2>Coverage · {p.name}</h2>
      <div className="breadth">
        {(
          [
            ["Checks", leaves.length - missing.length, leaves.length],
            [
              "Operators",
              ops.size,
              new Set(leaves.map((v) => v.check.operator)).size,
            ],
            ["Both outcomes", coverage.size - incomplete, coverage.size],
          ] as const
        ).map(([label, count, total]) => (
          <div key={label}>
            <svg viewBox="0 0 42 42" aria-hidden="true">
              <circle cx="21" cy="21" r="17" />
              <circle
                cx="21"
                cy="21"
                r="17"
                pathLength="100"
                strokeDasharray={`${(100 * count) / (total || 1)} 100`}
              />
            </svg>
            <span>
              {label}
              <strong>
                {count} / {total}
              </strong>
            </span>
          </div>
        ))}
      </div>
      <h3>Path coverage · {executions} completed</h3>
      {[...coverage].map(([path, item]) => (
        <div className="heat" key={path}>
          <code>{path}</code>
          <meter min={0} max={executions || 1} value={hits.get(path) ?? 0} />
          <span
            className={
              item.tone === "hot" ? "bad" : item.tone === "cool" ? "ok" : "warn"
            }
          >
            {item.label} · {hits.get(path) ?? 0}
          </span>
        </div>
      ))}
      <h3>Recommendations</h3>
      {repeats > 0 && (
        <p>
          {repeats} repeated captured inputs. Check that facts are stable before
          enabling caching.
        </p>
      )}
      {incomplete > 0 && (
        <p>
          Exercise missing outcomes with boundary samples. Check earlier short
          circuits before removing unused checks.
        </p>
      )}
      {duplicates.length > 0 && <p>Same revision · {duplicates.join(", ")}</p>}
      {unused.length > 0 && <p>No retained execution · {unused.join(", ")}</p>}
      <Code value={conflicts} title={`Conflicts · ${conflicts.length}`} />
      <Code title="Suggested input changes" value={candidates()} />
      <h3>Field dependencies</h3>
      {[...fields].map(([field, ids]) => (
        <div key={field}>
          <code>{field}</code> → {[...ids].join(", ")}
        </div>
      ))}
      {run?.input && !run.error ? (
        <>
          <Code title="Vitest regression" value={testSource(run, "vitest")} />
          <Code
            title="Jest regression"
            value={testSource(run, "@jest/globals")}
          />
        </>
      ) : (
        <p>
          Capture input on a successful execution to generate regression tests.
        </p>
      )}
    </>
  );
}
