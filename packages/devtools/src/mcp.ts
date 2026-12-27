import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { explain } from "@usex/rule-engine";
import { simulate } from "./Playground";
import { benchmark } from "./studio/Arena";
import { source, fixture } from "./studio/Record";
import { firstChange } from "./studio/Cross";
import { readSession } from "./session";
import type { Run } from "./runtime";
export function createRuleServer(rows: Run[], allowed: string[] = ["list"]) {
  const server = new McpServer({
    name: "usex-rule-inspector",
    version: "0.1.0",
  });
  for (const name of [
    "list",
    "inspect",
    "trace",
    "explain",
    "simulate",
    "benchmark",
    "generateTests",
    "compareSessions",
  ]) {
    if (!allowed.includes(name)) continue;
    server.registerTool(
      `rules.${name}`,
      {
        description: `Local recorded decisions · ${name}`,
        inputSchema: {
          id: z.string().optional(),
          input: z.record(z.string(), z.unknown()).optional(),
          other: z.string().max(8388608).optional(),
        },
      },
      async ({ id, input, other }) => {
        const r = [...rows].reverse().find((x) => x.id === id);
        const reply = (value: unknown) => ({
          content: [{ type: "text" as const, text: JSON.stringify(value) }],
        });
        if (name === "list") return reply([...new Set(rows.map((x) => x.id))]);
        if (name === "compareSessions")
          return reply(firstChange(rows, readSession(other ?? "")));
        if (!r) throw new Error("Choose a recorded ID");
        switch (name) {
          case "inspect":
            return reply(r.rule);
          case "trace":
            return reply(r.trace);
          case "explain":
            return reply(explain(r.trace));
          case "simulate":
            return reply(
              await simulate(
                JSON.stringify(r.rule),
                JSON.stringify(input ?? r.input ?? {}),
              ),
            );
          case "benchmark":
            return reply(await benchmark(r.rule, input ?? r.input ?? {}, 25));
          default:
            return reply(source(fixture(r)));
        }
      },
    );
  }
  return server;
}
