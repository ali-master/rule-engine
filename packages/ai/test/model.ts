import { MockLanguageModelV4 } from "ai/test";
import { Operators } from "@usex/rule-engine";
export const rule = {
  conditions: {
    and: [{ field: "age", operator: Operators.GreaterThan, value: 17 }],
    result: { value: true },
  },
};
export function modelReturning(text: string) {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: {
          total: 1,
          noCache: 1,
          cacheRead: undefined,
          cacheWrite: undefined,
        },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    }),
  });
}
