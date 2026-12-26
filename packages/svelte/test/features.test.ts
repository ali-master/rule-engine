import { decisionStore } from "../src";
import { vi, it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { writable } from "svelte/store";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("ignores stale Svelte store evaluations", async () => {
  const input = writable({ x: 1 });
  const results: boolean[] = [];
  const stop = decisionStore(rule, input).subscribe((s) => {
    if ("result" in s) results.push(s.result.isPassed);
  });
  input.set({ x: 0 });
  await vi.waitFor(() => expect(results).toEqual([false]));
  stop();
});
