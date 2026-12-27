import { it, expect } from "vitest";
import { createRoom } from "../src/room";
import { canApprove } from "../src/studio/Approvals";
it("requires nonempty passing evidence", () => {
  expect(canApprove([])).toBe(false);
  expect(canApprove([true, false])).toBe(false);
  expect(canApprove([true])).toBe(true);
});
it("rejects empty or inconsistent approvals before broadcasting", async () => {
  const handle = createRoom(() => ({ name: "Reviewer", role: "editor" }));
  const url = "https://local/reviews";
  const post = async (total: number, passed: number) =>
    (
      await handle(
        new Request(url, {
          method: "POST",
          body: JSON.stringify({
            kind: "review",
            key: "revision",
            status: "Approved",
            total,
            passed,
          }),
        }),
      )
    ).status;
  expect(await post(0, 0)).toBe(400);
  expect(await post(2, 1)).toBe(400);
  expect(await post(2, 3)).toBe(400);
  expect(await post(2, 2)).toBe(200);
  expect(await (await handle(new Request(url))).json()).toHaveLength(1);
});
