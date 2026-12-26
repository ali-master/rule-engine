import { vi, it, expect } from "vitest";
import { fireEvent } from "@testing-library/react";
import { pickRule } from "../src/picker";
import { createRecorder } from "../src/runtime";
it("inspects descendants, suppresses the host click and removes capture listeners", () => {
  const recorder = createRecorder();
  const button = document.createElement("button");
  const child = document.createElement("span");
  button.append(child);
  button.dataset.ruleId = "cart";
  const click = vi.fn();
  const select = vi.fn();
  button.addEventListener("click", click);
  document.body.append(button);
  const stop = pickRule(document, recorder, select);
  try {
    fireEvent.pointerMove(child);
    expect(document.body.textContent).toContain("cart · No run");
    fireEvent.click(child);
    expect(click).not.toHaveBeenCalled();
    expect(select).toHaveBeenCalledWith("cart");
  } finally {
    stop();
    recorder.destroy();
  }
  fireEvent.click(button);
  expect(click).toHaveBeenCalledOnce();
  button.remove();
});
