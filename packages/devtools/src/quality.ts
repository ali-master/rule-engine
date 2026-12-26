import { z } from "zod";
import { detectConflicts } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import type { Run } from "./runtime";
import { complexity } from "./studio/Complexity";
import { mutants } from "./studio/Mutants";
import { fixture } from "./studio/Record";
export { readSession } from "./session";
const percent = z.number().min(0).max(100).optional();
const schema = z
  .strictObject({
    minimumCoverage: percent,
    minimumMutationScore: percent,
    maximumComplexity: z.number().nonnegative().optional(),
    maximumExecutionTime: z
      .string()
      .regex(/^\d+(?:\.\d+)?ms$/)
      .refine((v) => Number.isFinite(Number.parseFloat(v)))
      .optional(),
    allowUnreachableBranches: z.boolean().optional(),
    allowContradictions: z.boolean().optional(),
  })
  .refine(
    (g) => Object.values(g).some((v) => v !== undefined),
    "Specify a threshold",
  );
export type QualityGates = z.infer<typeof schema>;
export async function evaluateQuality(
  runs: readonly Run[],
  config: QualityGates,
) {
  const gates = schema.parse(config);
  if (!runs.length) throw new Error("No executions");
  const groups = new Map<string, Run[]>();
  for (const r of runs) {
    const key = JSON.stringify([r.id, r.revision]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  const results = [];
  for (const rows of groups.values()) {
    const r = rows[0];
    const failures: string[] = [];
    if (rows.some((x) => x.error || x.overridden))
      failures.push("invalid execution");
    const { leaves, groups: paths } = checks(r.rule);
    const steps = rows.flatMap((x) => x.trace.steps);
    const seen = new Set(steps.map((s) => s.path));
    const passed = new Set(steps.filter((s) => s.isPassed).map((s) => s.path));
    const coverage = leaves.length
      ? (100 * leaves.filter((c) => seen.has(c.path)).length) / leaves.length
      : 0;
    const duration = rows.reduce((v, r) => Math.max(v, r.duration), 0);
    const cost = complexity(r.rule).cost;
    const unreachable = [...paths, ...leaves.map((x) => x.path)].filter(
      (p) => !passed.has(p),
    );
    const conflicts = detectConflicts(r.rule);
    if (gates.minimumCoverage !== undefined && coverage < gates.minimumCoverage)
      failures.push("coverage");
    if (gates.maximumComplexity !== undefined && cost > gates.maximumComplexity)
      failures.push("complexity");
    if (
      gates.maximumExecutionTime &&
      duration > Number.parseFloat(gates.maximumExecutionTime)
    )
      failures.push("duration");
    if (
      gates.allowContradictions === false &&
      conflicts.some(
        (x) => x.kind === "contradiction" || x.kind === "unsupported",
      )
    )
      failures.push("contradiction or unsupported analysis");
    if (gates.allowUnreachableBranches === false && unreachable.length)
      failures.push("reachability");
    let mutation: number | null = null;
    if (gates.minimumMutationScore !== undefined) {
      try {
        mutation = (await mutants(r, rows.map(fixture))).score;
      } catch {
        /* Missing fixtures or an invalid baseline fail this gate. */
      }
      if (mutation === null || mutation < gates.minimumMutationScore)
        failures.push("mutation");
    }
    results.push({
      id: r.id,
      revision: r.revision,
      coverage,
      duration,
      cost,
      unreachable,
      conflicts,
      mutation,
      failures,
      passed: !failures.length,
    });
  }
  return results;
}
export async function assertQuality(runs: readonly Run[], gates: QualityGates) {
  const result = await evaluateQuality(runs, gates);
  const failed = result.filter((r) => !r.passed);
  if (failed.length)
    throw new Error(
      failed
        .map((r) => `${r.id}@${r.revision}: ${r.failures.join(", ")}`)
        .join("\n"),
    );
  return result;
}
