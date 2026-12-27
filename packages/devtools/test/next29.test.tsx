import { it, expect } from "vitest";
import { run } from "./fixture";
import { traceChange, activity } from "../src/activity";
import { createRecorder } from "../src/runtime";

it("associates only new completions", async () => {
  const r = createRecorder();
  r.append([run]);
  await traceChange(r, "total", () => r.append([run]));
  expect(activity(r).read()[0].keys).toEqual(["2"]);
  r.destroy();
});
