import { vi, it, expect } from "vitest";
import { flash } from "../src/flash";
import { run } from "./fixture";
it("flashes only a linked element", () => {
  const el = document.createElement("div");
  el.animate = vi.fn();
  document.body.append(el);
  el.dataset.ruleId = "another";
  flash(run, document);
  el.dataset.ruleId = "ship";
  flash(run, document);
  expect(el.animate).toHaveBeenCalledOnce();
  el.remove();
});
