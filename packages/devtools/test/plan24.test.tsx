import { it, expect } from "vitest";
import { advise } from "../src/studio/Optimize";
import { run } from "./fixture";
it("requires evidence before proposing a cache", () => {
  expect(advise([run], 1).hints).toEqual([]);
  expect(advise([run, run], 1).hints.join()).toContain("caching");
});
