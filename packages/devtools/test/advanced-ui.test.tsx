import { vi, it, expect, afterEach } from "vitest";
import { z } from "zod";
import { waitFor, render, fireEvent, cleanup } from "@testing-library/react";
import Breakpoints from "../src/studio/Breakpoints";
import Health from "../src/studio/Health";
import { Lab } from "../src/studio/Lab";
import { NodeGraph } from "../src/studio/NodeGraph";
import { createRecorder } from "../src/runtime";
import { run } from "./fixture";

afterEach(cleanup);

function setup() {
  const recorder = createRecorder({ recording: { captureInputs: true } });
  recorder.append([run]);
  return {
    recorder,
    run,
    state: recorder.getSnapshot(),
    options: {},
    notify: vi.fn(),
    preview: vi.fn(),
    open: vi.fn(),
    inspect: vi.fn(),
    select: vi.fn(),
  };
}

it("connects each step to its closest recorded ancestor, ignoring empty and duplicate paths", () => {
  const leaf = "$.conditions.and[0].or[1]";
  const view = render(
    <NodeGraph
      paths={[leaf, "", "$.conditions", leaf]}
      node={(p) => <span>{p}</span>}
    />,
  );
  expect(view.container.querySelector("li li")?.textContent).toBe(leaf);
  expect(view.getAllByRole("listitem")).toHaveLength(2);
});

it("pauses a sandbox at the selected condition and resumes", async () => {
  const props = setup();
  try {
    const view = render(<Breakpoints {...props} />);
    const arm = view.getByRole("button", {
      name: "Breakpoint $.conditions.and[0]",
    });
    fireEvent.click(arm);
    expect(arm.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(view.getByText("Start sandbox"));
    const resume = await view.findByText("Continue");
    expect(view.container.querySelector("pre")?.textContent).toContain("85");
    fireEvent.click(resume);
    await waitFor(() => expect(view.queryByText("Continue")).toBeNull());
  } finally {
    props.recorder.destroy();
  }
});

it("excludes all disabled weights from the health score", () => {
  const props = setup();
  try {
    const view = render(<Health {...props} />);
    const score = () => view.container.querySelector("strong")?.textContent;
    expect(score()).toMatch(/^\d+$/);
    for (const slider of view.getAllByRole("slider"))
      fireEvent.change(slider, { target: { value: "0" } });
    expect(score()).toBe("—");
  } finally {
    props.recorder.destroy();
  }
});

it("keeps the experiment form, JSON, execution and reset synchronized", async () => {
  const execute = vi.fn(() => 42);
  const view = render(
    <Lab
      label="Try fault"
      initial={{ fault: "timeout", ms: 5 }}
      schema={z.object({ fault: z.string(), ms: z.number() })}
      execute={execute}
    />,
  );
  fireEvent.click(view.getByText("delay"));
  fireEvent.change(view.getByLabelText("ms"), { target: { value: "7" } });
  const settings = () =>
    JSON.parse(
      (view.getByLabelText("Experiment settings") as HTMLTextAreaElement).value,
    );
  expect(settings()).toEqual({ fault: "delay", ms: 7 });
  fireEvent.click(view.getByText("Try fault"));
  await waitFor(() =>
    expect(execute).toHaveBeenCalledWith({ fault: "delay", ms: 7 }),
  );
  fireEvent.click(view.getByText("Reset"));
  expect(settings()).toEqual({ fault: "timeout", ms: 5 });
});
