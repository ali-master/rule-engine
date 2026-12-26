import { it, expect } from "vitest";
import { freeze } from "../src/studio/Clock";
import { Operators } from "@usex/rule-engine";
it("uses the supplied offset without changing the source", () => {
  const r = {
    conditions: { and: [{ field: "x", operator: Operators.DateAfterNow }] },
  };
  const t = freeze(r, "2026-03-01T04:30+03:30");
  expect(t.now).toBe("2026-03-01T01:00:00.000Z");
  expect(t.draft.conditions).toMatchObject({
    and: [{ operator: Operators.DateAfter, value: t.now }],
  });
  expect(r.conditions.and[0].operator).toBe(Operators.DateAfterNow);
});
