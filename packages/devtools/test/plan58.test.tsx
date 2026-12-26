import { it, expect } from "vitest";
import { createRecorder } from "../src/runtime";
import { readSession, exportSession } from "../src/session";
import { share } from "../src/studio/Share";
import { run } from "./fixture";
it("edits and deletes only notes on real paths", () => {
  const r = createRecorder();
  r.append([run]);
  const rows = () => r.getSnapshot().runs;
  const key = rows()[0].key;
  r.annotate(key, "missing", "test");
  expect(rows()[0].notes).toBeUndefined();
  r.annotate(key, "$", "review");
  expect(readSession(exportSession(rows()))[0].notes?.$).toBe("review");
  expect(share(rows(), true)).not.toContain("review");
  r.annotate(key, "$", "");
  expect(rows()[0].notes?.$).toBeUndefined();
  r.destroy();
});
