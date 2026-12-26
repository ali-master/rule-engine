import { it, expect } from "vitest";
import { alternative } from "../src/studio/Why";
import { rule } from "./fixture";
it("verifies the nearest threshold edit", async () => {
  expect((await alternative(rule, { total: 85 })).candidate).toEqual({
    total: 100,
  });
  await expect(alternative(rule, { total: 100 })).rejects.toThrow("Already");
});
