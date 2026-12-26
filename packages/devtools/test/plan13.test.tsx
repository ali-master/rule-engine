import { it, expect } from "vitest";
import { fork } from "../src/studio/Branches";
it("preserves siblings and parents", () => {
  const a = [{ parent: -1, input: "{}", rule: "{}" }];
  const b = fork(fork(a, 0, "1", "2"), 0, "3", "4");
  expect(a).toHaveLength(1);
  expect(b.map((n) => n.parent)).toEqual([-1, 0, 0]);
  expect(b[1].input).toBe("1");
});
