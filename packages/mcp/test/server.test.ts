import { it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createRuleServer } from "../src";
it("serves validation, evaluation and private explanations through MCP", async () => {
  const server = createRuleServer();
  const client = new Client({ name: "test", version: "1" });
  const [left, right] = InMemoryTransport.createLinkedPair();
  await server.connect(left);
  await client.connect(right);
  try {
    expect((await client.listTools()).tools.map((t) => t.name).sort()).toEqual([
      "evaluate_rule",
      "explain_rule",
      "validate_rule",
    ]);
    const args = {
      rule: {
        conditions: {
          and: [{ field: "x", operator: "equals", value: "private" }],
        },
      },
      input: { x: "private" },
    };
    const run = (name: string) => client.callTool({ name, arguments: args });
    expect(JSON.stringify((await run("evaluate_rule")).content)).toContain(
      "isPassed",
    );
    expect(JSON.stringify((await run("explain_rule")).content)).not.toContain(
      "private",
    );
    expect(JSON.stringify((await run("validate_rule")).content)).toContain(
      "isValid",
    );
    expect(
      (
        await client.callTool({
          name: "evaluate_rule",
          arguments: { rule: {}, input: {} },
        })
      ).isError,
    ).toBe(true);
  } finally {
    await client.close();
    await server.close();
  }
});
