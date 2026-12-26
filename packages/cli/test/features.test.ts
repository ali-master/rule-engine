import { it, expect } from "vitest";
import { tmpdir } from "node:os";
import { writeFile, rm, mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { execute } from "../src";
it("validates, executes, tests and benchmarks local JSON", async () => {
  const root = await mkdtemp(join(tmpdir(), "rule-cli-"));
  try {
    const rule = join(root, "r.json");
    const input = join(root, "i.json");
    await writeFile(
      rule,
      JSON.stringify({
        conditions: { and: [{ field: "x", operator: "equals", value: 1 }] },
      }),
    );
    await writeFile(input, '{"x":1}');
    expect((await execute(["validate", rule])).ok).toBe(true);
    expect((await execute(["run", rule, input])).result).toMatchObject({
      isPassed: true,
    });
    expect((await execute(["bench", rule, input, "2"])).result).toMatchObject({
      count: 2,
    });
    await writeFile(
      input,
      '[{"name":"a","input":{"x":1},"expected":{"isPassed":false,"value":false}}]',
    );
    expect((await execute(["test", rule, input])).ok).toBe(false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
