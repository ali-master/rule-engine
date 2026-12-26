import { it, expect } from "vitest";
import { domain, dead } from "../src/studio/Dead";
import { run } from "./fixture";
it("distinguishes dead and reachable bounded policies", async () => {
  expect(await dead(run, domain('{"total":[10,20]}'))).toBe("Never matched");
  expect(await dead(run, [{ total: 101 }])).toBe("Reachable");
  expect(() => domain('{"x":[]}')).toThrow();
});
