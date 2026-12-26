import { vi, it, expect } from "vitest";
import { defineDevtoolsPlugin, createDevtools } from "../src/mount";
import { RuleEngine, Operators } from "@usex/rule-engine";
it("delivers each batch item once and tears plugins down", async () => {
  const stop = vi.fn();
  const run = vi.fn();
  const plugin = defineDevtoolsPlugin({
    id: "test",
    setup(ctx) {
      ctx.onRun(run);
      ctx.add("toolbar", () => null);
      return stop;
    },
  });
  const tools = createDevtools({
    plugins: [plugin],
    panel: { mode: "headless" },
  });
  const rule = {
    conditions: {
      and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      result: { value: true },
    },
  };
  try {
    await RuleEngine.evaluate(rule, [{ x: 1 }, { x: 2 }]);
    tools.pause();
    expect(run).toHaveBeenCalledTimes(2);
  } finally {
    tools.destroy();
  }
  expect(stop).toHaveBeenCalledOnce();
  expect(() => createDevtools({ plugins: [plugin, plugin] })).toThrow(
    "Duplicate",
  );
  expect(stop).toHaveBeenCalledTimes(2);
});
