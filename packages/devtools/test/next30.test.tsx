import { it, expect } from "vitest";
import { run } from "./fixture";
import { redundant } from "../src/studio/Redundant";
it("ignores cache hits and distant calls", () =>
  expect(
    redundant([
      run,
      { ...run, cache: "hit" },
      { ...run, key: "2" },
      { ...run, at: 990 },
    ]),
  ).toMatchObject([{ repeated: "2" }]));
