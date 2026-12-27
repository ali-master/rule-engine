import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { simulate } from "../Playground";
import { json } from "../model";
import { z } from "zod";
import { Lab } from "./Lab";
const stages = z
  .array(
    z.object({
      users: z.int().min(1).max(64),
      rounds: z.int().min(1).max(50),
      gap: z.int().min(0).max(500),
    }),
  )
  .min(1)
  .max(8);
export async function traffic(
  rule: RuleType,
  input: CriteriaObject,
  list: z.infer<typeof stages>,
) {
  const rows = [];
  for (const { users, rounds, gap } of list) {
    const times: number[] = [];
    let errors = 0;
    const start = performance.now();
    for (let i = 0; i < rounds; i++) {
      await Promise.all(
        Array.from({ length: users }, async () => {
          const t = performance.now();
          try {
            await simulate(json(rule), json(input));
          } catch {
            errors++;
          }
          times.push(performance.now() - t);
        }),
      );
      if (i + 1 < rounds) await new Promise((r) => setTimeout(r, gap));
    }
    rows.push({
      users,
      calls: times.length,
      errors,
      perSecond:
        (times.length * 1000) / Math.max(0.001, performance.now() - start),
      p95: times.sort((a, b) => a - b)[Math.ceil(0.95 * times.length) - 1],
    });
  }
  return rows;
}
export default function Traffic(ctx: StudioProps) {
  return (
    <Lab
      label="Start load test"
      initial={[
        { users: 1, rounds: 5, gap: 50 },
        { users: 12, rounds: 5, gap: 10 },
      ]}
      schema={stages}
      execute={(cfg) =>
        ctx.policy
          ? traffic(ctx.policy.rule, ctx.run?.input ?? {}, cfg)
          : "Select a rule"
      }
    />
  );
}
