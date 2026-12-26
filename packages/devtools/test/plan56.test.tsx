import { it, expect } from "vitest";
import { share } from "../src/studio/Share";
import { readSession } from "../src/session";
import { run } from "./fixture";
it("shares an anonymous summary or a validated session with explicit values", () => {
  const r = {
    ...run,
    application: "private",
    source: "private",
    stack: "private",
  };
  expect(share([r])).not.toMatch(/Free|total|ship|private|85/);
  expect(share([r], true)).not.toMatch(/private|85/);
  expect(readSession(share([r], true, true))[0].input).toEqual(run.input);
  expect(readSession(share([r], true))[0].trace.result.value).toBeUndefined();
});
