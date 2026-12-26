import { plugins } from "../src";
import { vi, it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("scopes hooks to one host and disposes across all surfaces", async () => {
  const host = plugins();
  const after = vi.fn();
  const remove = host.use({
    id: "test",
    before: (_, data) => ({ ...data, x: 1 }),
    after,
    builder: (p) => ({ ...p, readOnly: true }),
    visualizer: (p) => ({ ...p, title: "Test" }),
  });
  expect(() => host.use({ id: "test" })).toThrow();
  expect((await host.evaluate(rule, { x: 0 })).isPassed).toBe(true);
  expect(after).toHaveBeenCalledOnce();
  expect(host.builder({}).readOnly).toBe(true);
  expect(host.visualizer({ rule }).title).toBe("Test");
  remove();
  expect(host.builder({})).toEqual({});
  expect((await host.evaluate(rule, { x: 0 })).isPassed).toBe(false);
  expect(plugins().visualizer({ rule }).title).toBeUndefined();
});
