import { it, expect } from "vitest";
import { run } from "./fixture";
import { reason } from "../src/studio/Overlay";
it("links the first failing field", () =>
  expect(reason(run)).toContain("total"));
