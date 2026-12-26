import {
  wasm,
  ruleIndex,
  rete,
  parallel,
  memoryBound,
  distributed,
  compiledCache,
  bounded,
  adaptive,
} from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";

import { workerDecision, serveWorker } from "../src/browser";

const x = { field: "x", operator: Operators.Equals, value: 1 };
const y = { ...x, field: "y" };
const rule = { conditions: { and: [x] } };
const both = { conditions: { and: [x, y] } };
it("shares alpha nodes and prefix joins across policies and updates", async () => {
  const match = rete({ one: rule, two: both });
  expect(await match({ x: 1, y: 0 })).toEqual({
    matches: ["one"],
    evaluated: 2,
  });
  expect(await match({ x: 1, y: 1 })).toEqual({
    matches: ["one", "two"],
    evaluated: 1,
  });
  expect(() => rete({ bad: { conditions: { or: [x] } } })).toThrow();
});
it("retains uncertain rules while pruning by equality", () => {
  const find = ruleIndex({ a: rule, b: { conditions: { or: [x, y] } } });
  expect(find({ x: 0 })).toEqual(["b"]);
  expect(find({ x: 1 }).sort()).toEqual(["a", "b"]);
});
it("runs workers and preserves input order", async () => {
  expect(
    (await parallel(rule, [{ x: 1 }, { x: 0 }, { x: 1 }])).map(
      (d) => d.isPassed,
    ),
  ).toEqual([true, false, true]);
  await expect(parallel(rule, [], 0)).rejects.toThrow();
});
it("communicates with a dedicated worker and terminates", async () => {
  let stopped = false;
  let worker: Worker;
  const scope = {
    postMessage: (data: unknown) =>
      worker.onmessage?.({ data } as MessageEvent),
  } as Parameters<typeof serveWorker>[0];
  worker = {
    terminate() {
      stopped = true;
    },
    postMessage(data: unknown) {
      scope.onmessage?.({ data } as MessageEvent);
    },
  } as unknown as Worker;
  serveWorker(scope);
  expect((await workerDecision(worker, rule, { x: 1 })).isPassed).toBe(true);
  expect(stopped).toBe(true);
  await expect(
    workerDecision(worker, { conditions: {} }, {}),
  ).rejects.toThrow();
});
it("shares results with TTL and isolates tenants", async () => {
  const map = new Map<string, string>();
  let writes = 0;
  const client = {
    async get(k: string) {
      return map.get(k) ?? null;
    },
    async setEx(k: string, ttl: number, v: string) {
      expect(ttl).toBe(5);
      writes++;
      map.set(k, v);
    },
  };
  for (const tenant of ["a", "a", "b"])
    expect(
      (await distributed(client, tenant, rule, 5)({ x: 1 })).isPassed,
    ).toBe(true);
  expect(writes).toBe(2);
  await expect(
    distributed({ ...client, get: async () => "{}" }, "x", rule, 5)({}),
  ).rejects.toThrow();
});
it("versions compiled functions with bounded eviction", () => {
  const get = compiledCache(1);
  const a = get("a", "1", rule);
  expect(get("a", "1", rule)).toBe(a);
  expect(get("a", "2", rule)).not.toBe(a);
  expect(get("a", "1", rule)).not.toBe(a);
});
it("moves cheap rejecting predicates first without changing the rule", async () => {
  const run = adaptive(both);
  await run({ x: 1, y: 0 });
  expect((await run({ x: 1, y: 1 })).steps[0].field).toBe("y");
  expect(both.conditions.and[0]).toEqual(x);
});
it("runs all six numeric WASM predicates", () => {
  const ops = [
    Operators.Equals,
    Operators.NotEquals,
    Operators.GreaterThan,
    Operators.GreaterThanOrEquals,
    Operators.LessThan,
    Operators.LessThanOrEquals,
  ];
  expect(
    ops.map((operator) =>
      wasm({ conditions: { and: [{ ...x, operator }] } })({ x: 2 }),
    ),
  ).toEqual([false, true, true, true, false, false]);
  expect(() => wasm(rule)({ x: NaN })).toThrow();
});
it("charges UTF-8 bytes for rule, input and output", async () => {
  const size = Buffer.byteLength(JSON.stringify(rule));
  expect(() => memoryBound(rule, 1)).toThrow();
  await expect(memoryBound(rule, size + 9)({ x: "آ" })).rejects.toThrow(
    "Input",
  );
  await expect(memoryBound(rule, size + 10)({ x: 1 })).rejects.toThrow(
    "Output",
  );
  expect((await memoryBound(rule, 500)({ x: 1 })).isPassed).toBe(true);
});
it("rejects oversized trees before executing", async () => {
  const limits = { depth: 2, operations: 3, ms: 1000 };
  expect((await bounded(both, { x: 1, y: 1 }, limits)).isPassed).toBe(true);
  await expect(bounded(both, {}, { ...limits, operations: 2 })).rejects.toThrow(
    "Operations",
  );
  await expect(bounded(both, {}, { ...limits, depth: 1 })).rejects.toThrow(
    "Depth",
  );
  await expect(bounded(rule, {}, { ...limits, ms: 0 })).rejects.toThrow();
});
