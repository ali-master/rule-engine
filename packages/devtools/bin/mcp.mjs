import { readFileSync } from "node:fs";
import process from "node:process";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createRuleServer } from "../dist/mcp.js";
import { readSession } from "../dist/session.js";
const [file, ...allowed] = process.argv.slice(2);
if (!file) throw new Error("Expected a recording path");
void createRuleServer(
  readSession(readFileSync(file, "utf8")),
  allowed.length ? allowed : undefined,
).connect(new StdioServerTransport());
