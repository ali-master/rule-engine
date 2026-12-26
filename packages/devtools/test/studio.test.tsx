import { vi, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { catalog } from "../src/studio/catalog";
import { Results } from "../src/studio/ui";
import { createRecorder } from "../src/runtime";
import { run } from "./fixture";
it.each(catalog)(
  "opens $title with and without a selection",
  ({ component: View }) => {
    const recorder = createRecorder({
      recording: { captureInputs: true, captureOutputs: true },
    });
    const props = {
      recorder,
      options: { assistant: vi.fn() },
      notify: vi.fn(),
      preview: vi.fn(),
      open: vi.fn(),
      inspect: vi.fn(),
      select: vi.fn(),
    };
    try {
      const empty = render(<View {...props} state={recorder.getSnapshot()} />);
      empty.unmount();
      recorder.append([run]);
      const view = render(
        <View
          {...props}
          state={recorder.getSnapshot()}
          policy={run}
          run={run}
        />,
      );
      view.unmount();
    } finally {
      recorder.destroy();
    }
  },
);
it("presents quality results as metrics with the complete export", () => {
  const view = render(
    <Results
      value={[
        {
          id: "cart",
          passed: false,
          coverage: 93.333333,
          failures: ["mutation"],
        },
      ]}
    />,
  );
  expect(view.getByText("93.333")).toBeTruthy();
  fireEvent.click(view.getByText("Full result JSON"));
  expect(
    view.container.querySelector("details:last-child pre")?.textContent,
  ).toContain("93.333333");
  view.unmount();
});
