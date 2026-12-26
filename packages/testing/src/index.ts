import { isDeepStrictEqual } from "node:util";
import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
} from "@usex/rule-engine";

export interface RuleCase {
  name: string;
  input: CriteriaObject;
  expected: EvaluationResult<unknown>;
}

export async function runSuite(
  rule: RuleType,
  cases: readonly RuleCase[],
  engine = RuleEngine.getInstance(),
) {
  if (!cases.length) throw new RangeError("At least one scenario is required");
  const results = [];
  for (const { name, input, expected } of cases) {
    try {
      const { result: actual, steps } = await engine.trace(
        rule,
        structuredClone(input),
      );
      const passed =
        actual.isPassed === expected.isPassed &&
        isDeepStrictEqual(actual.value, expected.value) &&
        (!Object.hasOwn(expected, "message") ||
          expected.message === actual.message);
      results.push({ name, passed, expected, actual, steps });
    } catch (error) {
      results.push({ name, passed: false, expected, error });
    }
  }
  return { passed: results.every((item) => item.passed), results };
}
