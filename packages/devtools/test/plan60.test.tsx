import { it, expect } from "vitest";
import { archive } from "../src/studio/Repro";
import { unzipSync, strFromU8 } from "fflate";
import { run } from "./fixture";
it("exports an editable fixture separately from executable code", () => {
  const files = unzipSync(archive({ ...run, name: "untrusted!" }));
  expect(JSON.parse(strFromU8(files["fixture.json"])).input).toEqual(run.input);
  expect(strFromU8(files["decision.test.js"])).not.toContain("untrusted!");
  expect(JSON.parse(strFromU8(files["package.json"])).scripts.test).toBe(
    "vitest run",
  );
  expect(() => archive({ ...run, error: "oops" })).toThrow();
});
