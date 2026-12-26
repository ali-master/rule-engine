import { shallowRef, nextTick } from "vue";
import { vi, it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { useRule } from "../src";
it("observes changes and releases its watcher", async () => {
  const rule = shallowRef({
    conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
  });
  const input = shallowRef({ x: 1 });
  const { trace, stop } = useRule(rule, input);
  await vi.waitFor(() => expect(trace.value?.result.isPassed).toBe(true));
  input.value = { x: 2 };
  await vi.waitFor(() => expect(trace.value?.result.isPassed).toBe(false));
  stop();
  input.value = { x: 1 };
  await nextTick();
  expect(trace.value?.result.isPassed).toBe(false);
});
