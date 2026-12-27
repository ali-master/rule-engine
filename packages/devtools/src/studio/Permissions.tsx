import type { StudioProps } from "./ui";
import type { RuleType } from "@usex/rule-engine";
import { simulate } from "../Playground";
import { json } from "../model";
import { z } from "zod";
import { Lab } from "./Lab";
const matrix = z
  .array(
    z.object({
      role: z.string(),
      resource: z.string(),
      action: z.string(),
      allow: z.boolean(),
    }),
  )
  .max(500);
export async function permissions(
  rule: RuleType,
  rows: z.infer<typeof matrix>,
) {
  return Promise.all(
    rows.map(async ({ allow, ...input }) => {
      try {
        const actual = (await simulate(json(rule), json(input))).result
          .isPassed;
        return { ...input, expected: allow, actual, passed: actual === allow };
      } catch (e) {
        return { ...input, error: String(e), passed: false };
      }
    }),
  );
}
export default function Permissions(ctx: StudioProps) {
  return (
    <Lab
      label="Compare permissions"
      initial={[
        { role: "guest", resource: "order", action: "read", allow: false },
        { role: "staff", resource: "order", action: "read", allow: true },
      ]}
      schema={matrix}
      execute={(cfg) =>
        ctx.policy ? permissions(ctx.policy.rule, cfg) : "Select a rule"
      }
    />
  );
}
