import {
  specialize,
  solve,
  simplify,
  partial,
  missingFacts,
  equivalent,
  confidence,
} from "../src";
import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@usex/rule-engine";

const x = { field: "x", operator: Operators.Equals, value: 1 };
const y = { ...x, field: "y" };
const rule = { conditions: { and: [x, y] } };
it("folds known leaves and honors ordered fallback", async () => {
  expect((await partial(rule, { x: 1 })).remainingConditions).toEqual([
    { and: [y] },
  ]);
  expect((await partial(rule, { x: 0 })).status).toBe("failed");
  expect(
    (await partial({ conditions: [{ none: [x] }, rule.conditions] }, { x: 0 }))
      .status,
  ).toBe("passed");
  expect(
    (await partial({ conditions: [{ and: [y] }, { and: [x] }] }, { x: 1 }))
      .status,
  ).toBe("pending");
});
it("pins tenant facts across evaluations", async () => {
  const fixed = { x: 1 };
  const run = await specialize(rule, fixed);
  fixed.x = 2;
  expect((await run({ y: 1 })).isPassed).toBe(true);
  await expect(run({ x: 2 })).rejects.toThrow("binding");
  expect((await (await specialize(rule, { x: 2 }))({})).isPassed).toBe(false);
});
it("returns a real witness or null and bounds search", async () => {
  expect(await solve(rule, { x: [0, 1], y: [1] })).toEqual({ x: 1, y: 1 });
  expect(await solve(rule, { x: [2], y: [1] })).toBeNull();
  await expect(solve(rule, { x: [1, 2] }, 1)).rejects.toThrow(RangeError);
});
it("reports a distinguishing assignment including different outputs", async () => {
  expect((await equivalent(rule, rule, { x: [1], y: [1] })).equivalent).toBe(
    true,
  );
  expect(
    (await equivalent(rule, { conditions: { and: [x] } }, { x: [1], y: [0] }))
      .input,
  ).toEqual({ x: 1, y: 0 });
  expect(
    (
      await equivalent(
        rule,
        { conditions: { ...rule.conditions, result: { value: 2 } } },
        { x: [1], y: [1] },
      )
    ).equivalent,
  ).toBe(false);
});
it("applies idempotence, flattening and absorption without flattening NOR", () => {
  expect(
    simplify({ conditions: { and: [x, { and: [x] }, { or: [x, y] }] } })
      .conditions,
  ).toEqual({ and: [x] });
  expect(
    simplify({ conditions: { none: [{ none: [x] }] } }).conditions,
  ).toEqual({ none: [{ none: [x] }] });
});
it("ignores dead branches and includes dynamic operands once", async () => {
  expect(await missingFacts(rule, { x: 2 })).toEqual([]);
  expect(
    await missingFacts(
      { conditions: { and: [x, { ...x, value: "$.y" }] } },
      {},
    ),
  ).toEqual(["x", "y"]);
});
it("penalizes incomplete and low quality data", () => {
  expect(confidence(rule, { x: 1 }, { x: 0.6 })).toEqual({
    completeness: 0.5,
    score: 0.3,
  });
  expect(() => confidence(rule, { x: 1 }, { x: 2 })).toThrow();
});
it("preserves the engine's nested result selection across reductions", async () => {
  const input = { x: 1, y: 1 };
  for (const and of [
    [x, { and: [y] }],
    [{ and: [x] }, y],
    [x, { and: [y], result: { value: "nested" } }],
  ]) {
    const original = { conditions: { and, result: { value: "parent" } } };
    const engine = RuleEngine.getInstance();
    const expected = await engine.compile(original)(input);
    expect((await partial(original, input)).result?.value).toEqual(
      expected.value,
    );
    expect(await (await specialize(original, { y: 1 }))({ x: 1 })).toEqual(
      expected,
    );
    expect(await engine.compile(simplify(original))(input)).toEqual(expected);
  }
});
