import { it, expect } from "vitest";
import { execute } from "../src/studio/Runner";
import { fixture } from "../src/studio/Record";
import { run } from "./fixture";
it("reports an assertion mismatch", async () => {
  const t = fixture(run);
  t.expected = { isPassed: false };
  expect((await execute(t)).passed).toBe(true);
  t.expected.isPassed = true;
  expect((await execute(t)).passed).toBe(false);
});
