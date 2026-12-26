import { useState } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { Job } from "./ui";
import type { StudioProps } from "./ui";
export async function draft(
  ask: NonNullable<StudioProps["options"]["assistant"]>,
  question: string,
) {
  if (!question.trim()) throw new Error("Describe the policy first");
  const rule = (await ask({
    action: "Draft",
    question,
    rule: { conditions: {} },
  })) as RuleType;
  if (!RuleEngine.validate(rule).isValid)
    throw new Error("Invalid generated rule");
  return rule;
}
export default function Draft({ options }: StudioProps) {
  const [text, setText] = useState("");
  return options.assistant ? (
    <>
      <textarea
        aria-label="Policy description"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Free shipping for orders of $100 or more"
      />
      <Job label="Generate draft" run={() => draft(options.assistant!, text)} />
    </>
  ) : null;
}
