import { it, expect } from "vitest";
import { recordActions } from "../src/studio/Interactions";
import { activity } from "../src/activity";
import { createRecorder } from "../src/runtime";
it("omits field values and stops", () => {
  const r = createRecorder();
  const off = recordActions(document, r);
  const el = document.createElement("input");
  el.value = "private";
  document.body.append(el);
  el.click();
  off();
  el.click();
  expect(activity(r).read()).toHaveLength(1);
  expect(JSON.stringify(activity(r).read())).not.toContain("private");
  el.remove();
  r.destroy();
});
