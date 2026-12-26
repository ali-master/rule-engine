import { validateModule, rulePlugin } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
import { build } from "vite";
import { writeFile, rm, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("transforms policy imports and rejects invalid JSON rules", () => {
  expect(rulePlugin().enforce).toBe("pre");
  expect(
    validateModule(JSON.stringify(rule), "a.rule.json?policy")?.code,
  ).toContain("export default");
  expect(() => validateModule("{}", "a.rule.json")).toThrow();
  expect(validateModule("{}", "a.json")).toBeUndefined();
});
it("bundles a real policy import", async () => {
  const root = await mkdtemp(join(tmpdir(), "vite-rule-"));
  try {
    await writeFile(
      join(root, "entry.js"),
      'import rule from "./a.rule.json?policy";console.log(rule)',
    );
    await writeFile(join(root, "a.rule.json"), JSON.stringify(rule));
    const bundle = () =>
      build({
        root,
        configFile: false,
        plugins: [rulePlugin()],
        logLevel: "silent",
        build: {
          write: false,
          rollupOptions: { input: join(root, "entry.js") },
        },
      });
    expect(await bundle()).toBeTruthy();
    await writeFile(join(root, "a.rule.json"), "{}");
    await expect(bundle()).rejects.toThrow("Invalid policy");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
