import { it, expect } from "vitest";
import { run } from "./fixture";
import { deviations, baseline } from "../src/studio/Integrity";
it("detects config and version differences", () =>
  expect(
    deviations(
      baseline([run], {}),
      baseline([{ ...run, revision: "b" }], { environment: "new" }),
    ),
  ).toEqual(["Settings", "Rule ship"]));
