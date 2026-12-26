#!/usr/bin/env node
import { execute } from "./index";
execute(process.argv.slice(2))
  .then(({ ok, result }) => {
    console.log(JSON.stringify(result));
    if (!ok) process.exitCode = 1;
  })
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Invalid policy");
    process.exitCode = 2;
  });
