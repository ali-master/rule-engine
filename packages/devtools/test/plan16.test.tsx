import { vi, it, expect } from "vitest";
import { xray } from "../src/xray";
import { createRecorder } from "../src/runtime";
it("binds overlays and cleans them up", () => {
  const r = createRecorder({ enabled: false });
  const el = document.createElement("div");
  el.dataset.ruleId = "shop";
  el.getBoundingClientRect = () => new DOMRect(10, 40, 120, 44);
  document.body.append(el);
  const select = vi.fn();
  xray.start(r, select);
  const button = document.querySelector<HTMLButtonElement>(
    "[data-rule-overlay] button",
  )!;
  button.click();
  expect(select).toHaveBeenCalledWith("shop");
  xray.get(r)?.stop();
  expect(document.querySelector("[data-rule-overlay]")).toBeNull();
  el.remove();
  r.destroy();
});
