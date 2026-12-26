import { Operators } from "@usex/rule-engine";
import type { Run } from "../src/runtime";
export const rule = {
  conditions: {
    and: [
      { field: "total", operator: Operators.GreaterThanOrEquals, value: 100 },
    ],
    result: { value: "Free" },
  },
};
export const run: Run = {
  key: "1",
  id: "ship",
  name: "Shipping",
  group: "Shop",
  rule,
  revision: "a",
  instance: 1,
  environment: "local",
  at: 100,
  duration: 4,
  mutationMs: 0,
  mode: "evaluate",
  cache: "off",
  facts: [],
  input: { total: 85 },
  trace: {
    result: { isPassed: false, value: false },
    steps: [
      {
        path: "$.conditions.and[0]",
        kind: "constraint",
        field: "total",
        operator: Operators.GreaterThanOrEquals,
        isPassed: false,
        durationMs: 3,
        actual: 85,
        expected: 100,
      },
    ],
  },
};
