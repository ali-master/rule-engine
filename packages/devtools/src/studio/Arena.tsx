import { RuleEngine, Evaluator } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
export async function benchmark(
  rule: RuleType,
  input: CriteriaObject,
  n = 100,
) {
  if (
    !RuleEngine.validate(rule).isValid ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 5000
  )
    throw new Error("Invalid benchmark");
  const e = new Evaluator();
  const compiled = e.compile(rule);
  const memo = new Map();
  const cache = new Map();
  const modes = {
    standard: () => e.evaluateAsync(rule, input),
    compiled: () => compiled(input),
    cached: async () => {
      const key = JSON.stringify(input);
      if (!cache.has(key)) cache.set(key, await compiled(input));
      return cache.get(key);
    },
    incremental: async () =>
      (await e.trace(rule, input, false, undefined, undefined, undefined, memo))
        .result,
  };
  const rows = [];
  for (const [name, fn] of Object.entries(modes)) {
    const warm = await fn();
    const times = [];
    for (let i = 0; i < n; i++) {
      const start = performance.now();
      await fn();
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    rows.push({
      name,
      meanMs: times.reduce((a, b) => a + b) / n,
      p95Ms: times[Math.ceil(n * 0.95) - 1],
      decision: warm,
    });
  }
  return rows;
}
export default function Arena({ policy, run }: StudioProps) {
  return policy ? (
    <Job
      label="Benchmark four modes · 100 runs each"
      run={() => benchmark(policy.rule, run?.resolved ?? run?.input ?? {})}
    />
  ) : (
    <p>Select a rule</p>
  );
}
