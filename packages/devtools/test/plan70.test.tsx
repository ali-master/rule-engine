import { it, expect } from "vitest";
import { evaluateQuality, assertQuality } from "../src/quality";
import { run } from "./fixture";
it("fails CI on performance, reachability and unavailable mutations", async () => {
  const rows = await evaluateQuality([run], {
    maximumExecutionTime: "3ms",
    allowUnreachableBranches: false,
  });
  expect(rows[0].failures).toContain("duration");
  expect(rows[0].failures).toContain("reachability");
  await expect(
    assertQuality([run], { minimumCoverage: 100, maximumExecutionTime: "4ms" }),
  ).resolves.toHaveLength(1);
  await expect(assertQuality([run], { maximumComplexity: 0 })).rejects.toThrow(
    "complexity",
  );
  await expect(
    assertQuality([{ ...run, input: undefined }], { minimumMutationScore: 50 }),
  ).rejects.toThrow("mutation");
  await expect(assertQuality([], { minimumCoverage: 90 })).rejects.toThrow();
  await expect(
    evaluateQuality([run], { minimumCoverage: 101 }),
  ).rejects.toThrow();
});
