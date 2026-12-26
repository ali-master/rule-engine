import {
  scoreRules,
  RuleEngine,
  prioritize,
  optimizeRule,
  Operators,
  expandRules,
  evaluateWindow,
  evaluateScheduled,
  evaluateComputed,
  decide,
  counterfactual,
  chainRules,
} from "@root";
import { it, expect } from "vitest";

const engine = RuleEngine.getInstance();
const route = (value: number) => ({
  and: [{ field: "x", operator: Operators.GreaterThan, value }],
  result: { value },
});
const rule = { conditions: [route(1), route(2), route(3)] };
it("sorts priorities stably without mutating routes", async () => {
  const sorted = prioritize(rule, [1, 5, 5]);
  expect((await engine.evaluate(sorted, { x: 4 })).value).toBe(2);
  expect(rule.conditions[0]?.result.value).toBe(1);
  expect(() => prioritize(rule, [1])).toThrow();
});
it("selects first, best, all or payloads with consistent fallback", async () => {
  expect(await decide(rule, { x: 4 })).toMatchObject({ value: 1 });
  expect(await decide(rule, { x: 4 }, "collect")).toEqual([1, 2, 3]);
  expect(await decide(rule, { x: 3 }, "all")).toHaveLength(2);
  expect(await decide(rule, { x: 4 }, (item) => item.value)).toMatchObject({
    value: 3,
  });
  expect(
    await decide(
      { ...rule, default: { value: 42 } },
      { x: 0 },
      (item) => item.value,
    ),
  ).toMatchObject({ isPassed: false, value: 42 });
});
it("passes matched or fallback results downstream without mutating input", async () => {
  const input = { x: 2 };
  const next = {
    conditions: {
      and: [
        { field: "$.previous.value", operator: Operators.Equals, value: 1 },
      ],
    },
  };
  expect(await chainRules([rule, next], input)).toMatchObject([
    { value: 1 },
    { isPassed: true },
  ]);
  expect(
    await chainRules(
      [{ conditions: route(10), default: { value: 1 } }, next],
      input,
    ),
  ).toMatchObject([{ isPassed: false }, { isPassed: true }]);
  expect(input).toEqual({ x: 2 });
});
it("expands local groups, preserving literal payloads and rejecting cycles", async () => {
  const template = {
    conditions: {
      and: [{ $ref: "one" }],
      result: { value: { $ref: "literal" } },
    },
  };
  const expanded = expandRules(template, { one: route(1).and[0] });
  expect((await engine.evaluate(expanded, { x: 2 })).value).toEqual({
    $ref: "literal",
  });
  expect(() => expandRules(template, { one: { $ref: "one" } })).toThrow(
    "Circular",
  );
  expect(() => expandRules(template, {})).toThrow();
});
it("adds signed weights only for matches", async () => {
  const report = await scoreRules(
    [1, 2, 3].map((n, i) => ({
      rule: { conditions: route(n) },
      weight: [10, -3, 20][i]!,
    })),
    { x: 3 },
  );
  expect(report.score).toBe(7);
  expect(report.contributions.map((c) => c.points)).toEqual([10, -3, 0]);
  await expect(scoreRules([{ rule, weight: NaN }], {})).rejects.toThrow();
});
it("excludes the lower bound and future events and filters before counting", async () => {
  const events = [0, 1, 5, 10, 11].map((at) => ({ at, data: { x: at } }));
  const count = {
    conditions: {
      and: [{ field: "$.window.count", operator: Operators.Equals, value: 2 }],
    },
  };
  expect(
    (
      await evaluateWindow(count, {}, events, {
        now: 10,
        duration: 10,
        where: rule,
      })
    ).result.isPassed,
  ).toBe(true);
  await expect(
    evaluateWindow(count, {}, [], { now: 10, duration: 0 }),
  ).rejects.toThrow();
});
it("derives ordered fields without changing the source", async () => {
  const input = { price: 20, count: 3 };
  const total = {
    conditions: {
      and: [{ field: "$.computed.net", operator: Operators.Equals, value: 55 }],
    },
  };
  const result = await evaluateComputed(total, input, {
    gross: (data) => data.price * data.count,
    net: async (data) => data.computed.gross - 5,
  });
  expect(result.result.isPassed).toBe(true);
  expect(input).not.toHaveProperty("computed");
});
it("uses three-valued AND, OR and NONE when inputs are missing", async () => {
  const checks = [
    { field: "missing", operator: Operators.Equals, value: true },
    ...route(1).and,
  ];
  expect(await engine.truth({ conditions: { and: checks } }, { x: 0 })).toBe(
    false,
  );
  expect(
    await engine.truth({ conditions: { and: checks } }, { x: 2 }),
  ).toBeNull();
  expect(await engine.truth({ conditions: { or: checks } }, { x: 2 })).toBe(
    true,
  );
  expect(await engine.truth({ conditions: { none: checks } }, { x: 2 })).toBe(
    false,
  );
  expect(
    await engine.truth({ conditions: { none: checks } }, { x: 0 }),
  ).toBeNull();
  expect(await engine.truth(rule, {})).toBeNull();
});
it("runs scheduled policies only within inclusive start and exclusive end", async () => {
  const schedule = { start: 5, end: 10 };
  expect(await evaluateScheduled(rule, {}, schedule, 4)).toBeNull();
  expect(await evaluateScheduled(rule, { x: 2 }, schedule, 5)).not.toBeNull();
  expect(await evaluateScheduled(rule, {}, schedule, 10)).toBeNull();
  expect(await evaluateScheduled(rule, {}, { enabled: false }, 6)).toBeNull();
  expect(() => evaluateScheduled(rule, {}, { start: 10, end: 10 })).toThrow();
});
it("verifies nearest integer changes and detects impossible bounds", async () => {
  const and = [
    ...route(10).and,
    { field: "y", operator: Operators.LessThanOrEquals, value: 5 },
  ];
  const sample = { x: 2, y: 9 };
  expect(
    (await counterfactual({ conditions: { and } }, sample))?.candidate,
  ).toEqual({ x: 11, y: 5 });
  expect(sample.x).toBe(2);
  expect(
    await counterfactual(
      {
        conditions: {
          and: [...and, { field: "x", operator: Operators.LessThan, value: 8 }],
        },
      },
      sample,
    ),
  ).toBeNull();
});
it("removes only adjacent pure duplicates while preserving payloads and annotated checks", async () => {
  const check = route(1).and[0]!;
  const original = {
    conditions: {
      and: [check, check, { ...check, note: "keep" }],
      result: { value: 0 },
    },
  };
  const optimized = optimizeRule(original);
  expect(optimized.removed).toBe(1);
  expect(original.conditions.and).toHaveLength(3);
  for (const x of [0, 1, 2])
    expect(await engine.evaluate(optimized.rule, { x })).toEqual(
      await engine.evaluate(original, { x }),
    );
});
