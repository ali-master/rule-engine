import { it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createRuleServer } from "../src/mcp";
import { run } from "./fixture";
it("exposes only the requested tools over MCP", async () => {
  const server = createRuleServer([run]);
  const client = new Client({ name: "test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  try {
    await server.connect(a);
    await client.connect(b);
    expect((await client.listTools()).tools.map((x) => x.name)).toEqual([
      "rules.list",
    ]);
    expect(
      (await client.callTool({ name: "rules.list", arguments: {} })).content,
    ).toMatchObject([{ text: '["ship"]' }]);
  } finally {
    await client.close();
    await server.close();
  }
});
