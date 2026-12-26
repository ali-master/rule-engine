#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createRuleServer } from "./index";
createRuleServer()
  .connect(new StdioServerTransport())
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
