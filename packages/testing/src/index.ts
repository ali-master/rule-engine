import { isDeepStrictEqual } from "node:util";
import { RuleEngine, Operators, detectConflicts } from "@usex/rule-engine";
import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
  Constraint,
  Condition,
} from "@usex/rule-engine";

import { parse } from "csv-parse/sync";

export interface RuleCase {
  name: string;
  input: CriteriaObject;
  expected: EvaluationResult<unknown>;
}

export async function runSuite(
  rule: RuleType,
  cases: readonly RuleCase[],
  engine = RuleEngine.getInstance(),
) {
  if (!cases.length) throw new RangeError("At least one scenario is required");
  const results = [];
  for (const { name, input, expected } of cases) {
    try {
      const { result: actual, steps } = await engine.trace(
        rule,
        structuredClone(input),
      );
      const passed =
        actual.isPassed === expected.isPassed &&
        isDeepStrictEqual(actual.value, expected.value) &&
        (!Object.hasOwn(expected, "message") ||
          expected.message === actual.message);
      results.push({ name, passed, expected, actual, steps });
    } catch (error) {
      results.push({ name, passed: false, expected, error });
    }
  }
  return { passed: results.every((item) => item.passed), results };
}
function checks(rule: RuleType) {
  const leaves: { path: string; check: Constraint }[] = [];
  const groups: string[] = [];
  function visit(group: Condition, path: string) {
    groups.push(path);
    for (const gate of ["and", "or", "none"] as const)
      group[gate]?.forEach((check, i) => {
        const key = `${path}.${gate}[${i}]`;
        if ("field" in check) leaves.push({ path: key, check });
        else visit(check, key);
      });
  }
  if (Array.isArray(rule.conditions))
    rule.conditions.forEach((g, i) => visit(g, `$.conditions[${i}]`));
  else visit(rule.conditions, "$.conditions");
  return { leaves, groups };
}

function sample(seed: CriteriaObject, field: string, value: unknown) {
  const input = structuredClone(seed);
  let current = input;
  const keys = field.replace(/^\$\./, "").split(".");
  if (
    keys.some(
      (key) =>
        !/^\w+$/.test(key) ||
        ["__proto__", "constructor", "prototype"].includes(key),
    )
  )
    throw new Error(`Unsupported sample path ${field}`);
  for (const key of keys.slice(0, -1)) {
    if (!Object.hasOwn(current, key)) current[key] = {};
    if (
      !current[key] ||
      typeof current[key] !== "object" ||
      Array.isArray(current[key])
    )
      throw new Error("Incompatible sample field");
    current = current[key];
  }
  current[keys.at(-1)!] = structuredClone(value);
  return input;
}
export async function generateCases(
  rule: RuleType,
  seed: CriteriaObject = {},
): Promise<RuleCase[]> {
  const scenarios: RuleCase[] = [];
  for (const { path, check } of checks(rule).leaves) {
    const v = check.value;
    if (v === undefined || typeof v === "object" || String(v).includes("$."))
      continue;
    for (const value of [
      v,
      typeof v === "number"
        ? v + 1
        : typeof v === "boolean"
          ? !v
          : `${v}_other`,
    ]) {
      const input = sample(seed, check.field, value);
      scenarios.push({
        name: `${path} = ${JSON.stringify(value)}`,
        input,
        expected: (await RuleEngine.getInstance().trace(rule, input)).result,
      });
    }
  }
  return scenarios;
}

export function boundaryInputs(
  rule: RuleType,
  seed: CriteriaObject = {},
  step = 1,
) {
  if (!Number.isFinite(step) || step <= 0)
    throw new RangeError("Invalid boundary step");
  return checks(rule).leaves.flatMap(({ check, path }) => {
    const bounds = Array.isArray(check.value) ? check.value : [check.value];
    return bounds.flatMap((bound) => {
      if (typeof bound !== "number") return [];
      const values = [bound - step, bound, bound + step];
      if (
        values.some((value) => !Number.isFinite(value)) ||
        new Set(values).size < 3
      )
        throw new RangeError("Choose a representable step");
      return values.map((value) => ({
        path,
        value,
        input: sample(seed, check.field, value),
      }));
    });
  });
}

export function coverage(
  rule: RuleType,
  results: Awaited<ReturnType<typeof runSuite>>["results"],
) {
  const { groups, leaves } = checks(rule);
  const rows = [...groups, ...leaves.map((x) => x.path)].map((path) => ({
    path,
    passed: 0,
    failed: 0,
  }));
  const byPath = new Map(rows.map((row) => [row.path, row]));
  for (const item of results)
    for (const step of item.steps ?? []) {
      const row = byPath.get(step.path);
      if (row) row[step.isPassed ? "passed" : "failed"]++;
    }
  return {
    rows,
    observed: rows.reduce(
      (n, r) => n + Number(r.passed > 0) + Number(r.failed > 0),
      0,
    ),
    possible: rows.length * 2,
  };
}

export async function regression(
  before: RuleType,
  after: RuleType,
  inputs: readonly CriteriaObject[],
) {
  const cases: RuleCase[] = [];
  for (const [index, input] of inputs.entries()) {
    const { result } = await RuleEngine.getInstance().trace(
      before,
      structuredClone(input),
    );
    cases.push({
      name: String(index),
      input,
      expected: { ...result, message: result.message },
    });
  }
  return runSuite(after, cases);
}

export async function impact(
  before: RuleType,
  after: RuleType,
  inputs: readonly CriteriaObject[],
) {
  const { results } = await regression(before, after, inputs);
  const changes = results.filter((item) => !item.passed && item.actual);
  return {
    total: inputs.length,
    changes,
    errors: results.filter((item) => !item.actual),
    previousMatches: results.filter((item) => item.expected.isPassed).length,
    currentMatches: results.filter((item) => item.actual?.isPassed).length,
  };
}

export async function shadow(
  primary: RuleType,
  candidate: RuleType,
  input: CriteriaObject,
) {
  const live = await RuleEngine.getInstance().evaluate(primary, input);
  const comparison = Promise.resolve()
    .then(async () => {
      const baseline = structuredClone(live);
      const { result } = await RuleEngine.getInstance().trace(
        candidate,
        structuredClone(input),
      );
      return { changed: !isDeepStrictEqual(baseline, result), result };
    })
    .catch((error: unknown) => ({ error }));
  return { live, comparison };
}
export function lintRule(rule: RuleType) {
  const validation = RuleEngine.validate(rule);
  if (!validation.isValid) return { validation, duplicates: [], conflicts: [] };
  const duplicates: string[] = [];
  const seen = new Set<string>();
  for (const { check, path } of checks(rule).leaves) {
    const key = JSON.stringify([
      path.slice(0, path.lastIndexOf("[")),
      check.field,
      check.operator,
      check.value,
    ]);
    if (seen.has(key)) duplicates.push(path);
    else seen.add(key);
  }
  return { validation, duplicates, conflicts: detectConflicts(rule) };
}
export async function simulateDataset(
  rule: RuleType,
  text: string,
  format: "json" | "csv",
) {
  const inputs: unknown =
    format === "json"
      ? JSON.parse(text)
      : parse(text, {
          bom: true,
          skip_empty_lines: true,
          columns: (keys: string[]) => {
            if (
              keys.some((key) => !key || key === "__proto__") ||
              new Set(keys).size !== keys.length
            )
              throw new Error("Invalid CSV headers");
            return keys;
          },
        });
  if (
    !Array.isArray(inputs) ||
    inputs.some((row) => !row || Array.isArray(row) || typeof row !== "object")
  )
    throw new TypeError("Expected object rows");
  const rows = [];
  for (const input of inputs)
    rows.push((await RuleEngine.getInstance().trace(rule, input)).result);
  return {
    rows,
    matched: rows.filter((r) => r.isPassed).length,
    total: rows.length,
  };
}
export async function mutationTest(rule: RuleType, cases: readonly RuleCase[]) {
  if (!(await runSuite(rule, cases)).passed)
    throw new Error("Baseline must pass");
  const opposite = new Map([
    [Operators.Equals, Operators.NotEquals],
    [Operators.GreaterThan, Operators.LessThanOrEquals],
    [Operators.LessThan, Operators.GreaterThanOrEquals],
  ]);
  for (const [a, b] of [...opposite]) opposite.set(b, a);
  const mutants = [];
  for (const [index, { path, check }] of checks(rule).leaves.entries()) {
    const operator = opposite.get(check.operator);
    if (!operator) continue;
    const mutant = JSON.parse(JSON.stringify(rule));
    checks(mutant).leaves[index].check.operator = operator;
    const suite = await runSuite(mutant, cases);
    mutants.push({
      path,
      operator,
      status: suite.results.some((item) => !item.actual)
        ? "error"
        : suite.passed
          ? "survived"
          : "killed",
    });
  }
  return mutants;
}
