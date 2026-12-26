import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { RuleEngine } from "@usex/rule-engine";
import { importDmn } from "../src";
const xml = readFileSync(new URL("./table.xml", import.meta.url), "utf8");
it("imports strict thresholds and refuses unsupported hit policies", async () => {
  const rule = await importDmn(xml);
  const engine = RuleEngine.getInstance();
  expect((await engine.evaluate(rule, { score: 11 })).value).toBe(2);
  expect((await engine.evaluate(rule, { score: 10 })).isPassed).toBe(false);
  await expect(importDmn(xml.replace("FIRST", "COLLECT"))).rejects.toThrow();
  await expect(importDmn(xml.replace("score", "score + 1"))).rejects.toThrow();
});
