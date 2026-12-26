import { readFile, glob } from "node:fs/promises";
import { parsePolicy } from "./index";
async function check() {
  for await (const file of glob("policies/**/*.rule.{json,yaml,yml,ts}")) {
    try {
      parsePolicy(file, await readFile(file, "utf8"));
    } catch (error) {
      console.error(file, error);
      process.exitCode = 1;
    }
  }
}
void check();
