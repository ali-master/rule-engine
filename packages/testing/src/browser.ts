import type {
  RuleType,
  CriteriaObject,
  Constraint,
  Condition,
} from "@usex/rule-engine";
export function checks(rule: RuleType) {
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

export function sample(seed: CriteriaObject, field: string, value: unknown) {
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
