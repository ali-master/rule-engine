import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { sample } from "@usex/rule-engine-testing/browser";
import { canonical } from "./Duplicates";
import { simulate } from "../Playground";
import { json } from "../model";
import { z } from "zod";
import { Lab } from "./Lab";
const config = z.object({
  trials: z.int().min(1).max(10000),
  distribution: z.enum(["uniform", "triangular"]),
  ranges: z.record(z.string(), z.tuple([z.number(), z.number()])),
});
export async function monte(
  rule: RuleType,
  input: CriteriaObject,
  c: z.infer<typeof config>,
) {
  const results = new Map<string, number>();
  for (let i = 0; i < c.trials; i++) {
    let row = input;
    for (const [field, [a, b]] of Object.entries(c.ranges)) {
      if (b < a) throw new Error("Inverted range");
      const t =
        c.distribution === "uniform"
          ? Math.random()
          : (Math.random() + Math.random()) / 2;
      row = sample(row, field, a + t * (b - a));
    }
    const key = canonical((await simulate(json(rule), json(row))).result);
    results.set(key, (results.get(key) ?? 0) + 1);
    if (i % 100 === 99) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return [...results].map(([outcome, count]) => ({
    outcome,
    count,
    percent: (100 * count) / c.trials,
  }));
}
export default function Monte(ctx: StudioProps) {
  return (
    <Lab
      label="Estimate outcomes"
      initial={{
        trials: 1000,
        distribution: "uniform",
        ranges: { total: [0, 200] },
      }}
      schema={config}
      execute={(cfg) =>
        ctx.policy
          ? monte(ctx.policy.rule, ctx.run?.input ?? {}, cfg)
          : "Select a rule"
      }
    />
  );
}
