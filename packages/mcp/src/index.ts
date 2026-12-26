import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { RuleEngine, explain } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { z } from "zod";

export function createRuleServer() {
  const server = new McpServer({ name: "rule-engine", version: "0.0.1" });
  const engine = RuleEngine.getInstance();
  const object = z.record(z.string(), z.unknown());
  const reply = (value: unknown, isError = false) => ({
    content: [{ type: "text" as const, text: JSON.stringify(value) }],
    isError,
  });
  server.registerTool(
    "validate_rule",
    {
      description: "Check the structure of a rule without running it.",
      inputSchema: { rule: object },
    },
    ({ rule }) => reply(engine.validate(rule as unknown as RuleType)),
  );
  for (const name of ["evaluate_rule", "explain_rule"]) {
    server.registerTool(
      name,
      {
        description:
          name === "evaluate_rule"
            ? "Evaluate one trusted rule and return its result."
            : "Explain a trusted decision without returning field values.",
        inputSchema: { rule: object, input: object },
      },
      async ({ rule, input }) => {
        const policy = rule as unknown as RuleType;
        const validation = engine.validate(policy);
        if (!validation.isValid) return reply(validation, true);
        try {
          const trace = await engine.trace(policy, input);
          return reply(
            name === "evaluate_rule"
              ? trace.result
              : { explanation: explain(trace) },
          );
        } catch {
          return reply({ error: "Evaluation failed" }, true);
        }
      },
    );
  }
  return server;
}
