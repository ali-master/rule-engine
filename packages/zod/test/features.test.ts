import { z } from "zod";
import { it, expect } from "vitest";
import { toZod, ruleSchema, fromZod } from "../src";
it("preserves async refinements through a registered schema", async () => {
  const rule = fromZod(
    "age",
    "age",
    z.number().refine(async (age) => age >= 18),
  );
  const schema = toZod(rule);
  expect(await schema.parseAsync({ age: 18 })).toEqual({ age: 18 });
  expect((await schema.safeParseAsync({ age: 17 })).success).toBe(false);
  expect(ruleSchema.safeParse({ conditions: {} }).success).toBe(false);
});
