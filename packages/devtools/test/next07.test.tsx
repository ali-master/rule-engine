import { it, expect } from "vitest";
import { rule } from "./fixture";
import { shrink } from "../src/studio/Shrink";
it("removes redundant checks and inputs while retaining a match", async () => {
  const c = rule.conditions;
  const res = await shrink(
    { conditions: { ...c, and: [...c.and, ...c.and] } },
    { total: 109, foo: true },
  );
  expect(res.input).toEqual({ total: 109 });
  expect(res.rule.conditions).toEqual(c);
});
