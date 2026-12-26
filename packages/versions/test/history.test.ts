import { tmpdir } from "node:os";
import { join } from "node:path";
import { rm, mkdtemp } from "node:fs/promises";
import { Operators } from "@usex/rule-engine";
import { it, expect } from "vitest";
import { RuleVersions } from "../src";
it("retains snapshots across restarts, serializes competing writers and appends rollbacks", async () => {
  const root = await mkdtemp(join(tmpdir(), "versions-"));
  try {
    const store = new RuleVersions(root);
    const rule = {
      conditions: {
        and: [{ field: "x", operator: Operators.Equals, value: 1 }],
      },
    };
    expect(await store.save("policy", rule, 0)).toBe(1);
    const newer = { ...rule, default: { value: false } };
    const attempts = await Promise.allSettled([
      store.save("policy", newer, 1),
      store.save("policy", newer, 1),
    ]);
    expect(attempts.map((a) => a.status).sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    await expect(store.save("policy", rule, 1)).rejects.toThrow("conflict");
    expect(await store.rollback("policy", 1, 2)).toBe(3);
    expect(await new RuleVersions(root).read("policy", 3)).toEqual(rule);
    expect(await store.read("policy", 2)).toEqual(newer);
    await expect(store.save("policy", { conditions: {} }, 3)).rejects.toThrow();
    await expect(store.read("../bad", 1)).rejects.toThrow();
    expect(await store.history("policy")).toEqual([1, 2, 3]);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
