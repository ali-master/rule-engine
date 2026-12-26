import { vi, it, expect, afterAll } from "vitest";
import {
  RuleEngine,
  registerCustomOperator,
  Operators,
  operatorRegistry,
  OperatorCategory,
  Evaluator,
  AsyncOperatorStrategy,
} from "@root";
import type { OperatorsType, OperatorMetadata, OperatorContext } from "@root";

const name = "remote-match" as OperatorsType;
const lookup = vi.fn(async (value: unknown) => {
  if (value === "error") throw new Error("offline");
  return value === "ok";
});
class Remote extends AsyncOperatorStrategy {
  readonly metadata: OperatorMetadata = {
    name,
    displayName: name,
    description: name,
    category: OperatorCategory.COMPARISON,
    acceptedFieldTypes: ["string"],
    expectedValueType: "void",
    requiresValue: false,
    example: name,
  };
  evaluateAsync({ fieldValue }: OperatorContext) {
    return lookup(fieldValue);
  }
}
const engine = RuleEngine.getInstance();
registerCustomOperator(Remote);
afterAll(() => {
  operatorRegistry.unregister(name);
});
const rule = {
  conditions: {
    or: [
      { field: "local", operator: Operators.Equals, value: true },
      { field: "status", operator: name },
    ],
  },
};
it("awaits only visited checks and retains batch order", async () => {
  const batch = await engine.evaluate(rule, [
    { local: true, status: "error" },
    { local: false, status: "no" },
    { local: false, status: "ok" },
  ]);
  expect(batch).toMatchObject([
    { isPassed: true },
    { isPassed: false },
    { isPassed: true },
  ]);
  expect(lookup).toHaveBeenCalledTimes(2);
  expect(
    (await engine.trace(rule, { local: false, status: "ok" })).steps[1],
  ).toMatchObject({ isPassed: true, operator: name });
});
it("propagates rejections and prevents accidental synchronous matches", async () => {
  await expect(
    engine.evaluate(rule, { local: false, status: "error" }),
  ).rejects.toThrow("offline");
  expect(() =>
    new Evaluator().evaluate(rule, { local: false, status: "ok" }),
  ).toThrow("Async operators");
});
