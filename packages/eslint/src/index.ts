import type { Rule } from "eslint";
import { RuleEngine } from "@usex/rule-engine";
const valid: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [],
    messages: { invalid: "Invalid static rule. {{reason}}" },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee.type !== "Identifier" ||
          node.callee.name !== "defineRule"
        )
          return;
        const arg = node.arguments[0];
        if (arg?.type !== "ObjectExpression") return;
        let value;
        try {
          value = JSON.parse(context.sourceCode.getText(arg));
        } catch {
          return;
        }
        const result = RuleEngine.validate(value);
        if (!result.isValid)
          context.report({
            node: arg,
            messageId: "invalid",
            data: { reason: result.error?.message ?? "Missing conditions" },
          });
      },
    };
  },
};
export const rules = { "valid-rule": valid };
export default { rules };
