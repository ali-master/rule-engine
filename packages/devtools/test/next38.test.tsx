import { it, expect } from "vitest";
import { rule } from "./fixture";
import { failures } from "../src/studio/Failure";
it("distinguishes rejection and missing provider calls", async () => {
  const r = await failures(rule, { total: 200 }, "total", "unused", 1);
  expect(r[0].outcome).toBe("Allow");
  expect(r[1].outcome).not.toBe("Allow");
  expect(r[2].accessed).toBe(false);
});
