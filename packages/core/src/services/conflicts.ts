import { Operators } from "@root/enums";
import type { RuleType, Condition } from "@root/types";

type Domain =
  | { min: number; max: number; openMin: boolean; openMax: boolean }
  | string
  | boolean;
type Region = Map<string, Domain>;
const unbounded = {
  min: -Infinity,
  max: Infinity,
  openMin: false,
  openMax: false,
};

function intersect(a: Domain, b: Domain): Domain | null {
  if (typeof a !== "object" || typeof b !== "object") return a === b ? a : null;
  const min = Math.max(a.min, b.min);
  const max = Math.min(a.max, b.max);
  const openMin = (a.min === min && a.openMin) || (b.min === min && b.openMin);
  const openMax = (a.max === max && a.openMax) || (b.max === max && b.openMax);
  return min > max || (min === max && (openMin || openMax))
    ? null
    : { min, max, openMin, openMax };
}

function region(condition: Condition): Region | null | undefined {
  if (!condition.and || condition.or || condition.none) return;
  const fields: Region = new Map();
  for (const node of condition.and) {
    if (!("field" in node)) return;
    const { field, operator, value } = node;
    let domain: Domain;
    if (typeof value === "number" && Number.isFinite(value)) {
      switch (operator) {
        case Operators.Equals:
          domain = { ...unbounded, min: value, max: value };
          break;
        case Operators.GreaterThan:
        case Operators.GreaterThanOrEquals:
          domain = {
            ...unbounded,
            min: value,
            openMin: operator === Operators.GreaterThan,
          };
          break;
        case Operators.LessThan:
        case Operators.LessThanOrEquals:
          domain = {
            ...unbounded,
            max: value,
            openMax: operator === Operators.LessThan,
          };
          break;
        default:
          return;
      }
    } else if (
      operator === Operators.Equals &&
      (typeof value === "boolean" ||
        (typeof value === "string" && !value.includes("$.")))
    )
      domain = value;
    else return;
    const previous = fields.get(field);
    const common =
      previous === undefined ? domain : intersect(previous, domain);
    if (common === null) return null;
    fields.set(field, common);
  }
  return fields;
}

export interface RuleConflict {
  kind: "unsupported" | "contradiction" | "shadowed" | "overlap";
  route: number;
  earlier?: number;
}

export function detectConflicts(rule: RuleType): RuleConflict[] {
  const regions = (
    Array.isArray(rule.conditions) ? rule.conditions : [rule.conditions]
  ).map(region);
  const findings: RuleConflict[] = [];
  regions.forEach((current, route) => {
    if (!current) {
      findings.push({
        route,
        kind: current === null ? "contradiction" : "unsupported",
      });
      return;
    }
    for (let earlier = 0; earlier < route; earlier++) {
      const prior = regions[earlier];
      if (!prior) continue;
      let covered = true;
      let overlaps = true;
      for (const [field, domain] of prior) {
        const candidate = current.get(field);
        if (candidate === undefined) {
          covered = false;
          continue;
        }
        const common = intersect(domain, candidate);
        if (common === null) {
          overlaps = false;
          break;
        }
        if (
          typeof common === "object" &&
          typeof candidate === "object" &&
          (common.min !== candidate.min ||
            common.max !== candidate.max ||
            common.openMin !== candidate.openMin ||
            common.openMax !== candidate.openMax)
        )
          covered = false;
      }
      if (overlaps)
        findings.push({
          route,
          earlier,
          kind: covered ? "shadowed" : "overlap",
        });
    }
  });
  return findings;
}
