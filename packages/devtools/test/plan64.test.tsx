import { it, expect } from "vitest";
import { query } from "../src/studio/Query";
import { run } from "./fixture";
it("combines step filters and typed durations", () => {
  expect(
    query([run], "duration > 3ms AND status = failed field:total").result,
  ).toEqual([run]);
  expect(query([run], "duration>=4.5ms").result).toHaveLength(0);
  expect(() => query([], "duration:slow")).toThrow();
  expect(() => query([], "name:x AND")).toThrow();
});
