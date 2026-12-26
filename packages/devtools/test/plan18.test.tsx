import { it, expect } from "vitest";
import { markComponent } from "../src/adapters";
import { components } from "../src/studio/Components";
it("restores existing element attributes on teardown", () => {
  const el = document.createElement("section");
  document.body.append(el);
  el.dataset.ruleId = "old";
  const stop = markComponent(el, "Cart", "ship", "vue");
  expect(components(document)[0]).toMatchObject({
    name: "Cart",
    id: "ship",
    framework: "vue",
  });
  stop();
  expect(el.dataset.ruleId).toBe("old");
  el.remove();
});
