import { it, expect } from "vitest";
import { canApprove } from "../src/studio/Approvals";
it("requires nonempty passing evidence", () => {
  expect(canApprove([])).toBe(false);
  expect(canApprove([true, false])).toBe(false);
  expect(canApprove([true])).toBe(true);
});
