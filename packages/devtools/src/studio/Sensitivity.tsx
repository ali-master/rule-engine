import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { sample } from "@usex/rule-engine-testing/browser";
import { canonical } from "./Duplicates";
import { simulate } from "../Playground";
import { json } from "../model";
import { z } from "zod";
import { Lab } from "./Lab";
export async function sensitivity(
  rule: RuleType,
  input: CriteriaObject,
  fields: Record<string, unknown[]>,
) {
  const decide = async (x: CriteriaObject) =>
    canonical((await simulate(json(rule), json(x))).result);
  const base = await decide(input);
  return (
    await Promise.all(
      Object.entries(fields).map(async ([field, values]) => {
        let flips = 0;
        for (const v of values)
          if ((await decide(sample(input, field, v))) !== base) flips++;
        return {
          field,
          flips,
          total: values.length,
          percent: (100 * flips) / values.length,
        };
      }),
    )
  ).sort((a, b) => b.percent - a.percent);
}
export default function Sensitivity(ctx: StudioProps) {
  return (
    <Lab
      label="Rank fields"
      initial={{ total: [50, 75, 100, 150], member: [true, false] }}
      schema={z
        .record(z.string(), z.array(z.unknown()).min(1).max(100))
        .refine((v) => Object.keys(v).length <= 25)}
      execute={(cfg) =>
        ctx.run?.input
          ? sensitivity(ctx.run.rule, ctx.run.input, cfg)
          : "Capture input"
      }
    />
  );
}
