import {
  suggestSimplification,
  explainConflicts,
  draftRule,
  draftCases,
  describeRule,
  assistRule,
} from "@usex/rule-engine-ai";
import type { AssistantRequest } from "./Assistant";
export function createAssistant(
  model: Parameters<typeof describeRule>[0],
  language?: string,
) {
  return async ({ action, rule, question }: AssistantRequest) => {
    switch (action) {
      case "Draft":
        return draftRule(model, question ?? "");
      case "Explain":
        return describeRule(model, rule, language);
      case "Simplify":
        return suggestSimplification(model, rule);
      case "Suggest tests":
        return draftCases(model, rule);
      case "Find conflicts":
        return explainConflicts(model, rule);
      case "Ask":
        return assistRule(model, rule, question ?? "");
      default:
        throw new Error("Unknown assistant action");
    }
  };
}
