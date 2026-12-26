import { vi, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { wave, Ribbon } from "../src/Signals";
it("scales sparse samples and links step markers to the real trace", () => {
  expect(wave([])).toEqual([]);
  expect(wave([0])).toEqual([{ x: 150, y: 58 }]);
  const move = vi.fn();
  const view = render(
    <Ribbon
      steps={[{ path: "$", kind: "group", isPassed: false, durationMs: 0 }]}
      index={0}
      move={move}
    />,
  );
  const button = view.getByRole("button");
  expect(button.title).toContain("Failed");
  fireEvent.click(button);
  expect(move).toHaveBeenCalledWith(0);
  view.unmount();
});
