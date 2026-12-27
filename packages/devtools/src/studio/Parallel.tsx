import type { StudioProps } from "./ui";
import type { CriteriaObject } from "@usex/rule-engine";
import { simulate } from "../Playground";
import { json } from "../model";
import { z } from "zod";
import { Lab } from "./Lab";
export async function parallel(rules: unknown[], input: CriteriaObject) {
  return Promise.all(
    rules.map(async (r, index) => {
      try {
        return { index, ...(await simulate(json(r), json(input))).result };
      } catch (e) {
        return { index, error: String(e) };
      }
    }),
  );
}
export default function Parallel(ctx: StudioProps) {
  return (
    <Lab
      label="Compare candidates"
      initial={{
        input: ctx.run?.input ?? {},
        rules: [ctx.policy?.rule, ctx.policy?.rule],
      }}
      schema={z.object({
        input: z.record(z.string(), z.unknown()),
        rules: z.array(z.unknown()).min(1).max(8),
      })}
      execute={(cfg) => parallel(cfg.rules, cfg.input)}
    />
  );
}
