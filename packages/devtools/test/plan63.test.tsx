import { it, expect } from "vitest";
import { command } from "../src/studio/Console";
import { run } from "./fixture";
it("profiles recorded runs and rejects arbitrary JavaScript", () => {
  const s = { runs: [run], policies: [run], paused: false, active: 0 };
  expect(command(s, 'rules.profile("ship")')).toMatchObject({
    calls: 1,
    averageMs: 4,
  });
  expect(() => command(s, "rules.list();alert(1)")).toThrow();
  expect(() => command(s, "rules.inspect(window)")).toThrow();
});
