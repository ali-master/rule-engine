import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { z } from "zod";
import { Lab } from "./Lab";
export function estimate(
  rows: readonly Run[],
  c: { perMillion: number; perSecond: number; perFact: number },
) {
  const totals = new Map<string, number>();
  for (const r of rows)
    totals.set(
      r.id,
      (totals.get(r.id) ?? 0) +
        c.perMillion / 1e6 +
        (r.duration / 1000) * c.perSecond +
        r.facts.length * c.perFact,
    );
  return [...totals].map(([id, cost]) => ({ id, cost: cost.toFixed(8) }));
}
export default function CostEstimate(ctx: StudioProps) {
  return (
    <Lab
      label="Estimate spend"
      initial={{ perMillion: 1, perSecond: 0.01, perFact: 0.001 }}
      schema={z.object({
        perMillion: z.number().nonnegative(),
        perSecond: z.number().nonnegative(),
        perFact: z.number().nonnegative(),
      })}
      execute={(cfg) => estimate(ctx.state.runs, cfg)}
    />
  );
}
