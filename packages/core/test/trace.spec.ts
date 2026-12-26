import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@root";
import type { RuleType } from "@root";

const engine = RuleEngine.getInstance({ enableCaching: true });
const test = {
  field: "score",
  operator: Operators.GreaterThan,
  value: "$.limit",
};
const rule: RuleType = {
  conditions: [
    { and: [test, { or: [test, test] }], result: { value: "high" } },
    { none: [test], result: { value: "low" } },
  ],
};

it("records only visited nodes in completion order even after a cache hit", async () => {
  const input = { score: 20, limit: 10 };
  const result = await engine.evaluate(rule, input);
  const run = await engine.trace(rule, input);
  expect(run.result).toEqual(result);
  expect(run.steps.map((s) => s.path)).toEqual([
    "$.conditions[0].and[0]",
    "$.conditions[0].and[1].or[0]",
    "$.conditions[0].and[1]",
    "$.conditions[0]",
  ]);
  expect(
    run.steps.every(
      (s) => s.durationMs >= 0 && !("actual" in s) && !("expected" in s),
    ),
  ).toBe(true);
});

it("isolates concurrent runs and handles self references, nested failure and fallback", async () => {
  const [low, fallback] = await Promise.all([
    engine.trace(rule, { score: 5, limit: 10 }, { includeValues: true }),
    engine.trace(
      { conditions: { and: [test] }, default: { value: 0 } },
      { score: 1, limit: 3 },
    ),
  ]);
  expect(low.steps[0]).toMatchObject({
    actual: 5,
    expected: 10,
    isPassed: false,
  });
  expect(low.steps.at(-1)).toMatchObject({ operator: "none", isPassed: true });
  expect(fallback.steps.map((s) => s.path)).toEqual([
    "$.conditions.and[0]",
    "$.conditions",
    "$.default",
  ]);
  expect(fallback.result).toMatchObject({ value: 0, isPassed: false });
});

it("validates and traces values after mutations", async () => {
  await expect(engine.trace({ conditions: {} }, {})).rejects.toMatchObject({
    isValid: false,
  });
  engine.addMutation("score", () => 50);
  try {
    const run = await engine.trace(
      rule,
      { score: 1, limit: 10 },
      { includeValues: true },
    );
    expect(run.steps[0]?.actual).toBe(50);
  } finally {
    engine.clearMutations();
  }
});
it("waits at a step before running subsequent checks and allows cancellation", async () => {
  const paths: string[] = [];
  let resume!: () => void;
  const pause = new Promise<void>((resolve) => {
    resume = resolve;
  });
  let ready!: () => void;
  const waiting = new Promise<void>((resolve) => {
    ready = resolve;
  });
  const run = engine.trace(
    rule,
    { score: 20, limit: 10 },
    {
      onStep: async (step) => {
        paths.push(step.path);
        if (paths.length === 1) {
          ready();
          await pause;
        }
      },
    },
  );
  await waiting;
  expect(paths).toHaveLength(1);
  resume();
  expect((await run).steps.map((step) => step.path)).toEqual(paths);
  await expect(
    engine.trace(
      rule,
      { score: 1, limit: 10 },
      {
        onStep: async () => {
          throw new Error("cancel");
        },
      },
    ),
  ).rejects.toThrow("cancel");
});
