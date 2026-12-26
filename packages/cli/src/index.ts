import { readFile } from "node:fs/promises";
import { RuleEngine } from "@usex/rule-engine";
import { runSuite } from "@usex/rule-engine-testing";

export async function execute([
  command,
  file,
  source,
  iterations = "1000",
]: string[]) {
  if (!file || !["run", "validate", "test", "bench"].includes(command))
    throw new Error(
      "Usage: rule-engine <run|validate|test|bench> rule.json [data.json] [iterations]",
    );
  const load = async (path: string) => JSON.parse(await readFile(path, "utf8"));
  const rule = await load(file);
  const engine = RuleEngine.getInstance();
  if (command === "validate") {
    const result = engine.validate(rule);
    return { ok: result.isValid, result };
  }
  if (!source) throw new Error("Provide an input or suite file");
  const input = await load(source);
  if (command === "test") {
    const report = await runSuite(rule, input);
    return { ok: report.passed, result: report };
  }
  if (command === "run")
    return { ok: true, result: await engine.evaluate(rule, input) };
  const count = Number(iterations);
  if (!Number.isSafeInteger(count) || count < 1 || count > 1000000)
    throw new RangeError("Invalid iterations");
  const start = performance.now();
  for (let i = 0; i < count; i++) await engine.evaluate(rule, input);
  return { ok: true, result: { count, elapsedMs: performance.now() - start } };
}
