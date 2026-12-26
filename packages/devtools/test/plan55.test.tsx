import { it, expect } from "vitest";
import { environments } from "../src/studio/Environments";
import { run } from "./fixture";
it("pairs matching inputs across environments only", () => {
  expect(
    environments([run, run, { ...run, environment: "staging", duration: 7 }]),
  ).toMatchObject([{ ms: 3 }]);
  expect(
    environments([run, { ...run, environment: "other", input: {} }]),
  ).toEqual([]);
});
