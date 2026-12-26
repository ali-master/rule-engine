// @vitest-environment happy-dom
import { waitFor, renderHook } from "@testing-library/react";
import { Operators } from "@usex/rule-engine";
import { it, expect } from "vitest";
import { useRule } from "../src";
it("recomputes when the input changes", async () => {
  const rule = {
    conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
  };
  const hook = renderHook((input: { x: number }) => useRule(rule, input), {
    initialProps: { x: 1 },
  });
  await waitFor(() =>
    expect(hook.result.current.trace?.result.isPassed).toBe(true),
  );
  hook.rerender({ x: 2 });
  await waitFor(() =>
    expect(hook.result.current.trace?.result.isPassed).toBe(false),
  );
  hook.unmount();
});
