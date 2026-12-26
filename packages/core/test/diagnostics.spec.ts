import { vi, it, expect } from "vitest";
import { RuleEngine, Operators, observeEvaluations } from "@root";
import type { EvaluationEvent } from "@root";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("isolates observers and tracks cache hits, batches, compiled plans, and failures", async () => {
  const events: EvaluationEvent[] = [];
  const engine = RuleEngine.getInstance();
  engine.configure({ enableCaching: true });
  const run = engine.compile(rule);
  const bad = observeEvaluations(() => {
    throw new Error("broken extension");
  });
  const stop = observeEvaluations((e) => {
    if (e.phase !== "start") events.push(e);
  });
  try {
    await engine.evaluate(rule, [{ x: 1 }, { x: 0 }]);
    await engine.evaluate(rule, [{ x: 1 }, { x: 0 }]);
    await run({ x: 1 });
    await expect(engine.evaluate({ conditions: {} }, {})).rejects.toBeTruthy();
    expect(events.map((e) => e.cache)).toEqual(["miss", "hit", "off", "off"]);
    expect(events[0]!.steps.map((s) => s[0]!.isPassed)).toEqual([true, false]);
    expect(events[1]!.steps).toEqual([]);
    expect(events[2]!.mode).toBe("compiled");
    expect(events[2]!.steps[0]![0]!.field).toBe("x");
    expect(events[3]!.phase).toBe("error");
  } finally {
    bad();
    stop();
    engine.configure({});
  }
  await engine.evaluate(rule, { x: 1 });
  expect(events).toHaveLength(4);
});
it("captures real fact timing and preserves explicit traces without replay", async () => {
  const x = vi.fn(() => 1);
  const engine = RuleEngine.getInstance();
  engine.configure({ facts: { x } });
  const events: EvaluationEvent[] = [];
  const off = observeEvaluations((e) => {
    if (e.phase === "complete") events.push(e);
  });
  const r = {
    conditions: { and: [{ ...rule.conditions.and[0]!, field: "@fact:x" }] },
  };
  try {
    const trace = await engine.trace(r, {}, { includeValues: true });
    expect(events[0]!.steps[0]!).toEqual(trace.steps);
    expect(events[0]!.facts[0]!.name).toBe("x");
    await engine.capture(r, {});
    await engine.matches(r, {});
    await engine.truth(r, {});
    await engine.incremental(r)({});
    expect(x).toHaveBeenCalledTimes(5);
    expect(events.map((e) => e.mode)).toEqual([
      "trace",
      "capture",
      "matches",
      "truth",
      "incremental",
    ]);
  } finally {
    off();
    engine.configure({});
  }
});
it("retains completed rows if a later provider fails", async () => {
  const engine = RuleEngine.getInstance();
  const fact = vi
    .fn()
    .mockResolvedValueOnce(1)
    .mockRejectedValueOnce(new Error("offline"));
  engine.configure({ facts: { value: fact } });
  const errors: EvaluationEvent[] = [];
  const stop = observeEvaluations((e) => {
    if (e.phase === "error") errors.push(e);
  });
  try {
    await expect(
      engine.evaluate(
        {
          conditions: {
            and: [
              { field: "@fact:value", operator: Operators.Equals, value: 1 },
            ],
          },
        },
        [{}, {}, {}],
      ),
    ).rejects.toThrow("offline");
    expect(errors[0]?.result).toMatchObject([{ isPassed: true }]);
    expect(errors[0]?.steps).toHaveLength(2);
  } finally {
    stop();
    engine.configure({});
  }
});
