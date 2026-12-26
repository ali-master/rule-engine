import { useState } from "react";
import { simulate } from "../Playground";
import { canonical } from "./Duplicates";
import type { RuleType } from "@usex/rule-engine";
import { Job } from "./ui";
import type { StudioProps } from "./ui";
export async function property(rule: RuleType, raw: string) {
  const fc = await import("fast-check");
  const { fields, expectedPass } = JSON.parse(raw);
  const entries = Object.entries<{ type: string; min?: number; max?: number }>(
    fields,
  );
  if (!entries.length || entries.length > 64)
    throw new Error("Supply 1–64 fields");
  const model = Object.fromEntries(
    entries.map(([name, v]) => {
      if (
        !/^\w+$/.test(name) ||
        ["__proto__", "constructor", "prototype"].includes(name)
      )
        throw new Error("Unsupported field");
      if (v.type === "boolean") return [name, fc.boolean()];
      if (v.type === "integer")
        return [name, fc.integer({ min: v.min ?? -100, max: v.max ?? 1000 })];
      if (v.type === "string" && (v.max ?? 32) <= 1024)
        return [
          name,
          fc.string({ minLength: v.min ?? 0, maxLength: v.max ?? 32 }),
        ];
      throw new Error("Invalid field type or size");
    }),
  );
  const text = JSON.stringify(rule);
  const report = await fc.check(
    fc.asyncProperty(fc.record(model), async (input) => {
      const data = JSON.stringify(input);
      const a = await simulate(text, data);
      return expectedPass === undefined
        ? canonical(a.result) === canonical((await simulate(text, data)).result)
        : a.result.isPassed === expectedPass;
    }),
    { seed: 42, numRuns: 100 },
  );
  return {
    failed: report.failed,
    runs: report.numRuns,
    seed: report.seed,
    counterexample: report.counterexample,
    shrinks: report.numShrinks,
  };
}
export default function Properties({ policy }: StudioProps) {
  const [raw, setRaw] = useState(
    '{"fields":{"total":{"type":"integer","min":0,"max":300}}}',
  );
  return policy ? (
    <>
      <textarea
        aria-label="Generator schema"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <Job label="Check property" run={() => property(policy.rule, raw)} />
    </>
  ) : (
    <p>Select a rule</p>
  );
}
