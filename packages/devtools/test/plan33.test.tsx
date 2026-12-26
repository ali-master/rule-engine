import { it, expect } from "vitest";
import { mutants } from "../src/studio/Mutants";
import { fixture } from "../src/studio/Record";
import { run } from "./fixture";
it("exposes a surviving boundary edit", async () => {
  const t = fixture(run);
  t.expected = { isPassed: false };
  expect((await mutants(run, [t])).score).toBe(50);
  expect(run.rule.conditions).toBeTruthy();
});
