import { it, expect } from "vitest";
import { run } from "./fixture";
import { recommend } from "../src/studio/Recommend";
it("prioritizes execution errors", () =>
  expect(recommend({ ...run, error: "oops" }, [run])[0][0]).toContain("oops"));
