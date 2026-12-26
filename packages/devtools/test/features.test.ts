import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { vi, it, expect, afterEach } from "vitest";
import { RuleDevtools } from "../src";
import {
  within,
  render,
  fireEvent,
  cleanup,
  act,
} from "@testing-library/react";
import type { ExecutionTrace } from "@usex/rule-engine";
import { milliseconds, layout, json } from "../src/model";
it("renders developer controls without evaluating a rule on mount", () => {
  const rule = {
    conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
  };
  const html = renderToStaticMarkup(
    createElement(RuleDevtools, { rule, input: {}, traces: [] }),
  );
  expect(html).toContain("Live debugger");
  expect(html).toContain("Coverage");
  expect(html).not.toContain("Last decision");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const first = { field: "age", operator: Operators.GreaterThan, value: 18 };
const second = { field: "country", operator: Operators.Equals, value: "GB" };
const policy = { conditions: { and: [first, { or: [second] }] } };
const history = async () => {
  const engine = RuleEngine.getInstance();
  const traces = await Promise.all(
    ["US", "GB"].map((country) =>
      engine.trace(policy, { age: 27, country }, { includeValues: true }),
    ),
  );
  for (const trace of traces)
    trace.steps.forEach((s, i) => {
      s.durationMs = [3, 1, 2, 6, 0][i];
    });
  return traces;
};
const panel = (traces: ExecutionTrace[]) =>
  render(createElement(RuleDevtools, { rule: policy, input: {}, traces }));
it("does not charge group duration twice and handles sequential roots", async () => {
  const [trace] = await history();
  expect(layout(trace).spans.map((s) => [s.start, s.end])).toEqual([
    [0, 3],
    [3, 4],
    [3, 5],
    [0, 6],
    [6, 6],
  ]);
  expect(
    layout({ ...trace, steps: [...trace.steps, ...trace.steps] }).elapsed,
  ).toEqual(12);
  expect(milliseconds(0.001)).toEqual("<0.01");
});
it("selects the slowest check or a failed check and filters recorded traces", async () => {
  const traces = await history();
  const ui = panel(traces);
  const inspector = () => within(ui.getByLabelText("Inspector"));
  expect(inspector().getByText("age")).toBeTruthy();
  fireEvent.change(ui.getByLabelText("Filter traces"), {
    target: { value: "Failed" },
  });
  expect(inspector().getByText("country")).toBeTruthy();
  expect(inspector().getByText('"US"', { selector: "dd" })).toBeTruthy();
  expect(ui.getByRole("heading", { name: "Trace #001" })).toBeTruthy();
  fireEvent.click(inspector().getByText("Decision"));
  expect(inspector().getByText("Failed")).toBeTruthy();
  fireEvent.click(inspector().getByText("Rule"));
  expect(inspector().getByText('"conditions"')).toBeTruthy();
});
it("replays snapshots, pauses, scrubs and resets on trace change without evaluating", async () => {
  const traces = await history();
  const trace = vi.spyOn(RuleEngine.getInstance(), "trace");
  try {
    vi.useFakeTimers();
    const ui = panel(traces);
    const frame = ui.getByLabelText("Replay step") as HTMLInputElement;
    fireEvent.click(ui.getByLabelText("Replay speed 1×"));
    fireEvent.click(ui.getByLabelText("Play trace"));
    act(() => vi.advanceTimersByTime(500));
    expect(frame.value).toBe("1");
    fireEvent.click(ui.getByLabelText("Pause"));
    act(() => vi.advanceTimersByTime(3000));
    expect(frame.value).toBe("1");
    fireEvent.change(frame, { target: { value: "3" } });
    expect(frame.value).toBe("3");
    fireEvent.click(ui.getByRole("button", { name: /Trace #001/ }));
    expect((ui.getByLabelText("Replay step") as HTMLInputElement).value).toBe(
      "1",
    );
    expect(trace).not.toHaveBeenCalled();
  } finally {
    trace.mockRestore();
  }
});
it("provides an escape from empty filters and supports layout and theme changes", async () => {
  const ui = panel((await history()).slice(1));
  fireEvent.change(ui.getByLabelText("Filter traces"), {
    target: { value: "Failed" },
  });
  fireEvent.click(ui.getByText("Show all traces"));
  expect(ui.getByText("Timeline")).toBeTruthy();
  fireEvent.click(ui.getByLabelText("Dark mode"));
  expect(ui.getByLabelText("Light mode")).toBeTruthy();
  fireEvent.click(ui.getByLabelText("Expand view"));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(ui.getByLabelText("Expand view")).toBeTruthy();
});
it("renders an empty trace without invalid playback or invented values", () => {
  const ui = panel([{ result: { isPassed: false, value: false }, steps: [] }]);
  expect((ui.getByLabelText("Play trace") as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect(ui.queryByText("Actual")).toBeNull();
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  expect(json(cyclic)).toContain("Not serializable");
});

it("operates the view and graph radio groups independently", async () => {
  const ui = panel(await history());
  const choice = (name: string) =>
    ui.getByRole("radio", { name }) as HTMLInputElement;
  expect(choice("Timeline").checked).toBe(true);
  fireEvent.click(choice("Graph"));
  expect(choice("Timing").checked).toBe(true);
  fireEvent.click(choice("Coverage"));
  expect(choice("Coverage").checked).toBe(true);
  expect(choice("Graph").checked).toBe(true);
  fireEvent.click(choice("Timeline"));
  expect(ui.queryByRole("radiogroup", { name: "Graph mode" })).toBeNull();
});
