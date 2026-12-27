import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { RuleEngine } from "@usex/rule-engine";
import { canonical } from "./Duplicates";
import { simulate } from "../Playground";
import { json } from "../model";
import { Job } from "./ui";
export async function shrink(rule: RuleType, input: CriteriaObject) {
  let current = structuredClone({ rule, input });
  let tries = 0;
  async function observe(c: typeof current) {
    try {
      return canonical((await simulate(json(c.rule), json(c.input))).result);
    } catch (e) {
      return String(e);
    }
  }
  const baseline = await observe(current);
  function paths(x: unknown, p: string[], out: string[][]) {
    if (x && typeof x === "object")
      for (const [k, v] of Object.entries(x)) {
        if (p[0] === "input" || (Array.isArray(x) && x.length > 1))
          out.push([...p, k]);
        paths(v, [...p, k], out);
      }
  }
  while (tries < 256) {
    const out: string[][] = [];
    paths(current.input, ["input"], out);
    paths(current.rule, ["rule"], out);
    let changed = false;
    for (const path of out) {
      if (tries >= 256) break;
      tries++;
      const copy = structuredClone(current);
      const key = path.pop()!;
      const parent = path.reduce<object>((obj, k) => Reflect.get(obj, k), copy);
      if (Array.isArray(parent)) parent.splice(Number(key), 1);
      else Reflect.deleteProperty(parent, key);
      if (
        RuleEngine.validate(copy.rule).isValid &&
        (await observe(copy)) === baseline
      ) {
        current = copy;
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  return { ...current, baseline, tries };
}
export default function Shrink({ run }: StudioProps) {
  return run?.input ? (
    <Job label="Reduce this case" run={() => shrink(run.rule, run.input!)} />
  ) : (
    <p>Capture inputs first</p>
  );
}
