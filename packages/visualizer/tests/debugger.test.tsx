// @vitest-environment happy-dom
import { it, expect, afterEach } from "vitest";
import {
  waitFor,
  screen,
  render,
  fireEvent,
  cleanup,
} from "@testing-library/react";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { RuleDebugger } from "../src/Debugger";
import { TraceReplay } from "../src/Replay";
const rule = {
  conditions: {
    and: [1, 2].map((value) => ({
      field: "x",
      operator: Operators.GreaterThan,
      value,
    })),
  },
};
const input = { x: 3 };
afterEach(cleanup);
it("continues to a breakpoint, reviews history and finishes", async () => {
  const { container } = render(<RuleDebugger rule={rule} input={input} />);
  const button = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.change(screen.getByLabelText("Breakpoints"), {
    target: { value: "$.conditions.and[1]" },
  });
  button("Start");
  const current = () =>
    JSON.parse(container.querySelector("pre")!.textContent!).path;
  await waitFor(() => expect(current()).toBe("$.conditions.and[0]"));
  button("Continue");
  await waitFor(() => expect(current()).toBe("$.conditions.and[1]"));
  button("Back");
  expect(current()).toBe("$.conditions.and[0]");
  button("Next");
  expect(current()).toBe("$.conditions.and[1]");
  button("Continue");
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toContain('"isPassed":true'),
  );
});
it("seeks across recorded frames and pauses playback", async () => {
  const trace = await RuleEngine.getInstance().trace(rule, input);
  const { container } = render(<TraceReplay trace={trace} />);
  fireEvent.click(screen.getByText("Play"));
  fireEvent.change(screen.getByLabelText("Frame"), { target: { value: "2" } });
  expect(screen.getByText("Play")).toBeTruthy();
  expect(container.querySelector("pre")?.textContent).toContain('"result"');
});
