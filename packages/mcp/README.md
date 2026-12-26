# Phase 12 — @usex/rule-engine-mcp

Build core then run `bun run build` in this directory. Configure a local MCP client to launch the built stdio server with Node 22+. Replace the example absolute path with your checkout.

```json
{
  "mcpServers": {
    "rules": {
      "command": "node",
      "args": ["/path/to/rule-engine/packages/mcp/dist/stdio.js"]
    }
  }
}
```

Call validate_rule with a rule object to inspect isValid. Call evaluate_rule or explain_rule with the following arguments.

```json
{
  "rule": {
    "conditions": {
      "and": [{ "field": "tier", "operator": "equals", "value": "gold" }]
    }
  },
  "input": { "tier": "gold" }
}
```

Results are JSON text. Evaluation returns the engine result. Explanation returns an explanation string without values. Invalid decisions signal an MCP tool error. Use trusted local rules and non-sensitive data only. The client can see the full arguments and returned payload. This process does not sandbox expensive operators. No network listener, file or rule-management tools are provided. For embedding, connect createRuleServer() to an SDK transport. Run `bun run test:unit` for the SDK client round trip.
