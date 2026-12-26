import { RuleEngine, Operators } from "@usex/rule-engine";
import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
  Constraint,
} from "@usex/rule-engine";

import { Worker as Thread } from "node:worker_threads";

import { createHash } from "node:crypto";
const engine = RuleEngine.getInstance();
const comparisons = [
  Operators.Equals,
  Operators.NotEquals,
  Operators.GreaterThan,
  Operators.GreaterThanOrEquals,
  Operators.LessThan,
  Operators.LessThanOrEquals,
];
function flat(rule: RuleType) {
  const terms = !Array.isArray(rule.conditions) && rule.conditions.and;
  if (
    !RuleEngine.validate(rule).isValid ||
    !terms ||
    !terms.every(
      (n) =>
        "field" in n &&
        /^\w+$/.test(n.field) &&
        comparisons.includes(n.operator) &&
        !n.message &&
        ["number", "boolean", "string"].includes(typeof n.value) &&
        !String(n.value).includes("$."),
    )
  )
    throw new TypeError("Expected flat scalar conjunction");
  return terms as Constraint[];
}
export function rete(policies: Record<string, RuleType>) {
  const alpha = new Map<string, ReturnType<typeof engine.incremental>>();
  const joins = new Map<string, [string, string]>();
  const terminals = Object.entries(policies).map(([id, rule]) => {
    let prefix = "";
    for (const c of flat(rule)) {
      const key = JSON.stringify([c.field, c.operator, c.value]);
      if (!alpha.has(key))
        alpha.set(key, engine.incremental({ conditions: { and: [c] } }));
      const next = prefix + key;
      joins.set(next, [prefix, key]);
      prefix = next;
    }
    return { id, prefix };
  });
  return async (input: CriteriaObject) => {
    const memory = new Map([["", true]]);
    let evaluated = 0;
    for (const [key, run] of alpha) {
      const trace = await run(input);
      if (!trace.steps[0].reused) evaluated++;
      memory.set(key, trace.result.isPassed);
    }
    for (const [prefix, [left, right]] of joins)
      memory.set(prefix, !!memory.get(left) && !!memory.get(right));
    return {
      evaluated,
      matches: terminals.filter((t) => memory.get(t.prefix)).map((t) => t.id),
    };
  };
}

export function ruleIndex(policies: Record<string, RuleType>) {
  const buckets = new Map<string, Map<unknown, string[]>>();
  const always: string[] = [];
  for (const [id, rule] of Object.entries(policies)) {
    if (!RuleEngine.validate(rule).isValid) throw new TypeError("Invalid rule");
    let anchor: Constraint | undefined;
    try {
      anchor = flat(rule).find((c) => c.operator === Operators.Equals);
    } catch {
      /* Complex rules must remain candidates. */
    }
    if (!anchor) {
      always.push(id);
      continue;
    }
    const values = buckets.get(anchor.field) ?? new Map();
    values.set(anchor.value, [...(values.get(anchor.value) ?? []), id]);
    buckets.set(anchor.field, values);
  }
  return (input: CriteriaObject) => {
    const ids = new Set(always);
    for (const [field, values] of buckets)
      for (const id of values.get(input[field]) ?? []) ids.add(id);
    return [...ids];
  };
}
export async function parallel(
  rule: RuleType,
  inputs: CriteriaObject[],
  workers = 2,
) {
  if (!Number.isSafeInteger(workers) || workers < 1)
    throw new RangeError("Invalid worker count");
  const count = Math.min(workers, inputs.length);
  const output: EvaluationResult[] = [];
  const batch = Math.ceil(inputs.length / count);
  const source = `import {parentPort,workerData} from "node:worker_threads"
import {RuleEngine} from ${JSON.stringify(import.meta.resolve("@usex/rule-engine"))}
const run=RuleEngine.getInstance().compile(workerData.rule)
for(const row of workerData.rows)parentPort.postMessage(await run(row))`;
  await Promise.all(
    Array.from(
      { length: count },
      (_, i) =>
        new Promise<void>((resolve, reject) => {
          let offset = i * batch;
          const rows = inputs.slice(offset, offset + batch);
          const worker = new Thread(
            new URL(`data:text/javascript,${encodeURIComponent(source)}`),
            { workerData: { rule, rows } },
          );
          worker.on("message", (result) => {
            output[offset++] = result;
          });
          worker.once("error", reject);
          worker.once("exit", (code) =>
            code === 0 && offset === i * batch + rows.length
              ? resolve()
              : reject(new Error("Worker failed")),
          );
        }),
    ),
  );
  return output;
}

export * from "./browser";
export function distributed(
  client: {
    get: (key: string) => Promise<string | null>;
    setEx: (key: string, seconds: number, value: string) => Promise<unknown>;
  },
  namespace: string,
  rule: RuleType,
  ttl: number,
) {
  if (!namespace || !Number.isSafeInteger(ttl) || ttl < 1)
    throw new RangeError("Invalid cache policy");
  const run = engine.compile(rule);
  const prefix = JSON.stringify([namespace, rule]);
  return async (input: CriteriaObject): Promise<EvaluationResult> => {
    const key = `rule:${createHash("sha256")
      .update(prefix)
      .update(JSON.stringify(input))
      .digest("hex")}`;
    const cached = await client.get(key);
    if (cached !== null) {
      const result = JSON.parse(cached);
      if (
        typeof result?.isPassed !== "boolean" ||
        !Object.hasOwn(result, "value")
      )
        throw new Error("Invalid cached decision");
      return result;
    }
    const decision = await run(input);
    await client.setEx(key, ttl, JSON.stringify(decision));
    return decision;
  };
}

export function compiledCache(capacity = 100) {
  if (!Number.isSafeInteger(capacity) || capacity < 1)
    throw new RangeError("Invalid capacity");
  const plans = new Map<string, ReturnType<typeof engine.compile>>();
  return (id: string, version: string, rule: RuleType) => {
    const key = JSON.stringify([id, version, rule]);
    const run = plans.get(key) ?? engine.compile(rule);
    plans.delete(key);
    plans.set(key, run);
    if (plans.size > capacity) plans.delete(plans.keys().next().value!);
    return run;
  };
}

export function adaptive(rule: RuleType) {
  const snapshot = structuredClone(rule);
  const terms = flat(snapshot).map((term) => ({ term, misses: 0, cost: 0 }));
  return async (input: CriteriaObject) => {
    const order = [...terms].sort(
      (a, b) => b.misses / (1 + b.cost) - a.misses / (1 + a.cost),
    );
    const plan = {
      ...snapshot,
      conditions: {
        ...(snapshot.conditions as import("@usex/rule-engine").Condition),
        and: order.map((t) => t.term),
      },
    };
    const trace = await engine.trace(plan, input);
    let i = 0;
    for (const step of trace.steps)
      if (step.kind === "constraint") {
        const record = order[i++];
        record.cost += step.durationMs;
        if (!step.isPassed) record.misses++;
      }
    return trace;
  };
}

export function wasm(rule: RuleType) {
  const snapshot = structuredClone(rule);
  const checks = flat(snapshot).map((c) => {
    if (!Number.isFinite(c.value))
      throw new TypeError("Expected finite threshold");
    // (param f64 f64) (result i32) local.get 0, local.get 1, f64 comparison
    const opcode = [0x61, 0x62, 0x64, 0x66, 0x63, 0x65][
      comparisons.indexOf(c.operator)
    ];
    const module = new WebAssembly.Module(
      Uint8Array.from([
        0,
        97,
        115,
        109,
        1,
        0,
        0,
        0,
        1,
        7,
        1,
        96,
        2,
        124,
        124,
        1,
        127,
        3,
        2,
        1,
        0,
        7,
        5,
        1,
        1,
        102,
        0,
        0,
        10,
        9,
        1,
        7,
        0,
        32,
        0,
        32,
        1,
        opcode,
        11,
      ]),
    );
    const compare = new WebAssembly.Instance(module).exports.f as (
      a: number,
      b: number,
    ) => number;
    return (input: CriteriaObject) => {
      if (!Number.isFinite(input[c.field]))
        throw new TypeError("Expected finite input");
      return !!compare(input[c.field], c.value as number);
    };
  });
  return (input: CriteriaObject) => checks.every((test) => test(input));
}

export function memoryBound(rule: RuleType, bytes: number) {
  if (!Number.isSafeInteger(bytes) || bytes < 1)
    throw new RangeError("Invalid byte budget");
  const size = (data: unknown) =>
    new TextEncoder().encode(JSON.stringify(data)).length;
  const available = bytes - size(rule);
  if (available < 0) throw new RangeError("Rule exceeds byte budget");
  const run = engine.compile(rule);
  return async (input: CriteriaObject) => {
    const remaining = available - size(input);
    if (remaining < 0) throw new RangeError("Input exceeds byte budget");
    const result = await run(input);
    if (size(result) > remaining)
      throw new RangeError("Output exceeds byte budget");
    return result;
  };
}

export async function bounded(
  rule: RuleType,
  input: CriteriaObject,
  limits: { depth: number; operations: number; ms: number },
) {
  const start = performance.now();
  for (const n of [limits.depth, limits.operations, limits.ms])
    if (!Number.isSafeInteger(n) || n < 1)
      throw new RangeError("Invalid budget");
  const clock = () => {
    if (performance.now() - start >= limits.ms)
      throw new RangeError("Time exhausted");
  };
  let remaining = limits.operations;
  function visit(
    node: Constraint | import("@usex/rule-engine").Condition,
    depth: number,
  ) {
    clock();
    if (--remaining < 0) throw new RangeError("Operations exhausted");
    if (depth > limits.depth) throw new RangeError("Depth exhausted");
    if (!("field" in node))
      for (const child of node.and ?? node.or ?? node.none ?? [])
        visit(child, depth + 1);
  }
  for (const root of Array.isArray(rule.conditions)
    ? rule.conditions
    : [rule.conditions])
    visit(root, 1);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new RangeError("Time exhausted")),
        Math.min(2147483647, limits.ms),
      );
    });
    const trace = await Promise.race([
      engine.trace(rule, input, { onStep: async () => clock() }),
      timeout,
    ]);
    clock();
    return trace.result;
  } finally {
    clearTimeout(timer);
  }
}
