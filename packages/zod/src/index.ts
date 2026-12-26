import { z } from "zod";
import {
  RuleEngine,
  registerCustomOperator,
  OperatorCategory,
  AsyncOperatorStrategy,
} from "@usex/rule-engine";
import type {
  RuleType,
  OperatorsType,
  OperatorMetadata,
  OperatorContext,
} from "@usex/rule-engine";
export const ruleSchema = z.custom<RuleType>(
  (value) =>
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    RuleEngine.validate(value as RuleType).isValid,
  "Invalid rule",
);
export function toZod(rule: RuleType) {
  const policy = ruleSchema.parse(rule);
  return z.record(z.string(), z.unknown()).refine(async (data) => {
    const { result } = await RuleEngine.getInstance().trace(policy, data);
    return result.isPassed && result.value === true;
  }, "Policy rejected input");
}
export function fromZod(
  name: string,
  field: string,
  schema: z.ZodType,
): RuleType {
  if (!name.trim() || !field.trim())
    throw new Error("Missing schema name or field");
  const operator = `zod:${name}` as OperatorsType;
  RuleEngine.getInstance();
  class ZodCheck extends AsyncOperatorStrategy {
    readonly metadata: OperatorMetadata = {
      name: operator,
      displayName: name,
      category: OperatorCategory.TYPE,
      acceptedFieldTypes: ["any"],
      expectedValueType: "void",
      requiresValue: false,
      description: `Zod schema ${name}`,
      example: name,
    };
    async evaluateAsync(context: OperatorContext) {
      return (await schema.safeParseAsync(context.fieldValue)).success;
    }
  }
  registerCustomOperator(ZodCheck);
  return {
    conditions: { and: [{ field, operator }], result: { value: true } },
  };
}
