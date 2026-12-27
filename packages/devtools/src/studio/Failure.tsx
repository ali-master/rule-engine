import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { RuleEngine, Evaluator } from "@usex/rule-engine";
import { z } from "zod";
import { Lab } from "./Lab";
export async function failures(
  rule: RuleType,
  input: CriteriaObject,
  key: string,
  provider: string,
  value: unknown,
) {
  if (!RuleEngine.validate(rule).isValid) throw new Error("Invalid rule");
  const rows = [];
  for (const fault of ["normal", "missing", "error", "timeout"]) {
    let accessed = false;
    const row = { ...input };
    if (fault === "missing") delete row[key];
    try {
      const trace = await new Evaluator().trace(rule, row, true, {
        [provider]: () => {
          accessed = true;
          if (fault === "error" || fault === "timeout") throw new Error(fault);
          return value;
        },
      });
      rows.push({
        fault,
        accessed,
        outcome: trace.result.isPassed ? "Allow" : "Deny",
      });
    } catch (e) {
      rows.push({ fault, accessed, outcome: "Unresolved", error: String(e) });
    }
  }
  return rows;
}
export default function Failure(ctx: StudioProps) {
  return (
    <Lab
      label="Probe fallbacks"
      initial={{
        input: ctx.run?.input ?? {},
        key: "total",
        provider: "credit",
        value: 100,
      }}
      schema={z.object({
        input: z.record(z.string(), z.unknown()),
        key: z.string(),
        provider: z.string(),
        value: z.unknown(),
      })}
      execute={(cfg) =>
        ctx.policy
          ? failures(
              ctx.policy.rule,
              cfg.input,
              cfg.key,
              cfg.provider,
              cfg.value,
            )
          : "Select a rule"
      }
    />
  );
}
