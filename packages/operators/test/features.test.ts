import { RuleEngine } from "@usex/rule-engine";
import type { OperatorsType } from "@usex/rule-engine";
import { it, expect } from "vitest";
import {
  withinRadius,
  withinLast,
  versionGreaterThan,
  sumWhere,
  standardDeviation,
  some,
  similarity,
  semverSatisfies,
  registerExtras,
  percentile,
  percentageOf,
  median,
  matchesSchema,
  levenshteinDistance,
  jalaliDate,
  isWeekend,
  isPrivateIp,
  isIpv6,
  isHoliday,
  iranNationalCode,
  iranMobile,
  iranIban,
  ipInCidr,
  insidePolygon,
  hasKeys,
  fuzzyMatch,
  filter,
  every,
  distanceBetween,
  deepEquals,
  decimalBetween,
  currencyEquals,
  countWhere,
  average,
  ageBetween,
} from "../src";

registerExtras();
function cases(
  operator: OperatorsType,
  yes: unknown,
  no: unknown,
  value?: any,
) {
  it(operator, async () => {
    const rule = { conditions: { and: [{ field: "x", operator, value }] } };
    const matches = await RuleEngine.getInstance().evaluate(rule, [
      { x: yes },
      { x: no },
      { x: undefined },
    ]);
    if (!Array.isArray(matches)) throw new TypeError("Missing batch results");
    expect(matches.map((r) => r.isPassed)).toEqual([true, false, false]);
  });
}
cases(withinRadius, [0, 0], [1, 1], { center: [0, 0], km: 1 });
cases(
  insidePolygon,
  [1, 1],
  [4, 4],
  [
    [0, 0],
    [3, 0],
    [3, 3],
    [0, 3],
  ],
);
cases(distanceBetween, [0, 1], [0, 0], { to: [0, 0], min: 110, max: 112 });
cases(
  currencyEquals,
  { amount: "12.30", currency: "USD" },
  { amount: "12.30", currency: "EUR" },
  { amount: "12.3", currency: "USD" },
);
cases(percentageOf, "0.03", "0.04", { base: "0.30", percent: 10 });
cases(decimalBetween, "0.01", "0.0101", ["0", "0.01"]);
cases(isWeekend, "2026-12-26", "2026-12-25");
cases(isHoliday, "2026-12-25", "2026-12-26", ["2026-12-25"]);
cases(withinLast, 99, 101, { now: 100, duration: 5 });
cases(ageBetween, "2008-05-01", "2008-05-02", {
  asOf: "2026-05-01",
  min: 18,
  max: 20,
});
cases(ipInCidr, "10.0.0.1", "10.0.1.1", "10.0.0.0/24");
cases(isIpv6, "2001:db8::1", "10.0.0.1");
cases(isPrivateIp, "192.168.1.1", "8.8.8.8");
cases(some, [{ ok: false }, { ok: true }], [{ ok: false }], { ok: true });
cases(every, [{ ok: true }], [{ ok: false }], { ok: true });
cases(filter, [{ ok: false }, { ok: true }], [{ ok: false }], {
  where: { ok: true },
  expected: [{ ok: true }],
});
cases(countWhere, [{ ok: false }, { ok: true }], [{ ok: false }], {
  where: { ok: true },
  count: 1,
});
cases(
  sumWhere,
  [
    { ok: true, n: 2 },
    { ok: true, n: 1 },
  ],
  [{ ok: true }],
  { where: { ok: true }, field: "n", total: "3" },
);
cases(average, [2, 4], [1, 2], { min: 3, max: 3 });
cases(median, [5, 3, 1], [1, 2], { min: 3, max: 3 });
cases(percentile, [1, 3, 5], [1, 2], { percentile: 50, min: 3, max: 3 });
cases(standardDeviation, [1, 3], [2, 2], { min: 1, max: 1 });
cases(fuzzyMatch, "Henry", "Alice", "Henri");
cases(similarity, "cat", "dog", { to: "car", min: 0.6 });
cases(levenshteinDistance, "cat", "dog", { to: "car", max: 1 });
cases(semverSatisfies, "1.2.3", "2.0.0", "^1.0.0");
cases(versionGreaterThan, "1.10.0", "1.2.0", "1.3.0");
cases(
  matchesSchema,
  { foo: 2 },
  { foo: "2" },
  {
    type: "object",
    properties: { foo: { type: "number" } },
    required: ["foo"],
  },
);
it("rejects asynchronous schemas without evaluating them", async () => {
  const rule = {
    conditions: {
      and: [
        {
          field: "x",
          operator: matchesSchema,
          value: { $async: true, type: "string" },
        },
      ],
    },
  };
  expect(
    (await RuleEngine.getInstance().evaluate(rule, { x: 1 })).isPassed,
  ).toBe(false);
});
cases(deepEquals, { y: 1, x: [2] }, { y: 1, x: [3] }, { x: [2], y: 1 });
cases(hasKeys, { a: false, b: 0 }, { a: false }, ["a", "b"]);
cases(iranNationalCode, "0499370899", "1234567890");
cases(iranIban, "IR820540102680020817909002", "IR000540102680020817909002");
cases(iranMobile, "09123456789", "02112345678");
cases(jalaliDate, "1403-01-01", "1403-12-31");
