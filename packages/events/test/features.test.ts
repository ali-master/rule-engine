import {
  stream,
  stateful,
  slidingWindow,
  sequence,
  pattern,
  deduplicate,
  correlate,
  absence,
} from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";

const a = { type: "open", at: 1 };
const b = { type: "close", at: 2 };
const check = { field: "$.counts.open", operator: Operators.Equals, value: 1 };
it("combines counts with current event across a bounded history", async () => {
  const push = pattern(
    {
      conditions: {
        and: [check, { ...check, field: "$.event.type", value: "close" }],
      },
    },
    2,
  );
  expect((await push(a)).isPassed).toBe(false);
  expect((await push(b)).isPassed).toBe(true);
  expect((await push({ ...b, at: 4 })).isPassed).toBe(false);
  await expect(push(a)).rejects.toThrow();
});
it("commits isolated state only after successful reduction", async () => {
  const s = stateful(
    { conditions: { and: [{ ...check, field: "state" }] } },
    0,
    (n, e) => {
      if (e.type === "close") throw new Error("closed");
      return n + 1;
    },
  );
  expect((await s.push(a)).isPassed).toBe(false);
  await expect(s.push(b)).rejects.toThrow();
  expect(s.snapshot()).toBe(1);
  expect((await s.push(a)).isPassed).toBe(true);
});
it("detects overlapping contiguous matches within deadline", () => {
  const next = sequence(["open", "open"], 2);
  expect(next(a)).toBeUndefined();
  expect(next({ ...a, at: 3 })).toHaveLength(2);
  expect(next({ ...a, at: 4 })).toHaveLength(2);
  expect(next({ ...a, at: 7 })).toBeUndefined();
  expect(() => sequence([], 0)).toThrow();
});
it("evicts on arrival and idle ticks", () => {
  const window = slidingWindow(1);
  window(1, a);
  expect(window(2, b)).toEqual([a, b]);
  expect(window(3)).toEqual([b]);
  expect(window(4)).toEqual([]);
  expect(() => window(3)).toThrow();
});
it("isolates histories by correlation id", () => {
  const join = correlate(5, (e) => e.id ?? "");
  join({ ...a, id: "1" });
  expect(join({ ...b, id: "2" })).toHaveLength(1);
  expect(join({ ...b, id: "1" })).toHaveLength(2);
  expect(() => join(b)).toThrow();
});
it("alerts once for overdue keys and accepts on-time replies", () => {
  const d = absence(5);
  d.expect("a", 0);
  d.expect("b", 0);
  expect(d.observe("a", 5)).toBe(true);
  expect(d.tick(5)).toEqual([]);
  expect(d.observe("b", 6)).toBe(false);
  expect(d.tick(6)).toEqual(["b"]);
  expect(d.tick(7)).toEqual([]);
});
it("evaluates in order and propagates abort", async () => {
  async function* source() {
    yield a;
    yield b;
  }
  const controller = new AbortController();
  const out = stream(
    source(),
    { conditions: { and: [{ ...check, field: "type", value: "open" }] } },
    controller.signal,
  );
  expect((await out.next()).value).toMatchObject({
    event: a,
    decision: { isPassed: true },
  });
  controller.abort();
  await expect(out.next()).rejects.toThrow();
});
it("accepts ids once per fixed interval", () => {
  const accept = deduplicate(1);
  expect([1, 2, 3].map((at) => accept({ ...a, at, id: "same" }))).toEqual([
    true,
    false,
    true,
  ]);
  expect(() => accept(b)).toThrow();
});
