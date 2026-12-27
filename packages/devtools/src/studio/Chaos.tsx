import type { StudioProps } from "./ui";
import type { RuleType } from "@usex/rule-engine";
import { RuleEngine, Evaluator } from "@usex/rule-engine";
import { z } from "zod";
import { Lab } from "./Lab";
const scenario = z.object({
  input: z.record(z.string(), z.unknown()),
  drop: z.string(),
  provider: z.string().min(1),
  value: z.unknown(),
  fault: z.enum(["delay", "timeout", "disconnect", "error"]),
  delayMs: z.int().min(0).max(2000),
});
export async function chaos(rule: RuleType, c: z.infer<typeof scenario>) {
  if (!RuleEngine.validate(rule).isValid) throw new Error("Invalid rule");
  const input = { ...c.input };
  delete input[c.drop];
  return new Evaluator().trace(rule, input, true, {
    [c.provider]: async () => {
      await new Promise((resolve) => setTimeout(resolve, c.delayMs));
      if (c.fault !== "delay") throw new Error(`Injected ${c.fault}`);
      return c.value;
    },
  });
}
export default function Chaos(ctx: StudioProps) {
  return (
    <Lab
      label="Inject locally"
      initial={{
        input: ctx.run?.input ?? {},
        drop: "",
        provider: "credit",
        value: 100,
        fault: "timeout",
        delayMs: 100,
      }}
      schema={scenario}
      execute={(cfg) =>
        ctx.policy ? chaos(ctx.policy.rule, cfg) : "Select a rule"
      }
    />
  );
}
