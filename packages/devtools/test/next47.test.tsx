import { it, expect } from "vitest";
import { peers } from "../src/Cursors";
it("expires cursor positions and isolates views", () => {
  const p = {
    seq: 1,
    by: "A",
    data: {
      kind: "cursor" as const,
      view: "a",
      x: 0,
      y: 0,
      at: 0,
      client: "b",
    },
  };
  expect(peers([p], "a", 1, "a")).toHaveLength(1);
  expect(peers([p], "a", 6000, "a")).toHaveLength(0);
  expect(peers([p], "b", 1, "a")).toHaveLength(0);
});
