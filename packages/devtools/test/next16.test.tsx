import { it, expect } from "vitest";
import { rule } from "./fixture";
import { chaos } from "../src/studio/Chaos";
it("injects timeouts at provider access", async () => {
  const r = structuredClone(rule);
  r.conditions.and[0].field = "@fact:credit";
  await expect(
    chaos(r, {
      input: {},
      provider: "credit",
      drop: "",
      value: 0,
      fault: "timeout",
      delayMs: 0,
    }),
  ).rejects.toThrow("timeout");
});
