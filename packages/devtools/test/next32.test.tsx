import { it, expect } from "vitest";
import { run } from "./fixture";
import { retained } from "../src/studio/Leaks";
it("excludes actively retained runs", () => {
  const refs = [new WeakRef(run)];
  expect(retained(refs, [run])).toBe(0);
  expect(retained(refs, [])).toBe(1);
});
