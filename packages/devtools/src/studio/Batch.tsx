import { useState } from "react";
import { parse } from "csv-parse/browser/esm/sync";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { simulate } from "../Playground";
import { json } from "../model";
import { Job } from "./ui";
import type { StudioProps } from "./ui";
export function dataset(text: string): CriteriaObject[] {
  if (text.length > 4194304 || new Blob([text]).size > 4194304)
    throw new Error("Limit 4 MiB");
  const list = text.trim().startsWith("[")
    ? JSON.parse(text)
    : parse(text, {
        columns: true,
        skip_empty_lines: true,
        cast: (v, c) =>
          !c.header &&
          /^(true|false|-?\d+(?:\.\d+)?)$/.test(v) &&
          !/^0\d/.test(v)
            ? JSON.parse(v)
            : v,
      });
  if (
    !Array.isArray(list) ||
    !list.length ||
    list.length > 10000 ||
    list.some((v) => !v || typeof v !== "object" || Array.isArray(v))
  )
    throw new Error("Supply 1–10,000 objects");
  return list;
}
export async function batch(rule: RuleType, text: string) {
  const start = performance.now();
  const rows = dataset(text);
  const raw = json(rule);
  const errors: string[] = [];
  let matches = 0;
  for (const [i, input] of rows.entries()) {
    try {
      if ((await simulate(raw, json(input))).result.isPassed) matches++;
    } catch (e) {
      errors.push(`Row ${i + 1} · ${String(e)}`);
    }
    if (i % 100 === 99) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return {
    rows: rows.length,
    matches,
    fallbacks: rows.length - matches - errors.length,
    failed: errors.length,
    examples: errors.slice(0, 25),
    ms: performance.now() - start,
  };
}
export default function Batch({ policy, run }: StudioProps) {
  const [raw, setRaw] = useState(() => json([run?.input ?? {}]));
  return policy ? (
    <>
      <textarea
        aria-label="CSV or JSON"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <Job label="Simulate dataset" run={() => batch(policy.rule, raw)} />
    </>
  ) : (
    <p>Select a rule</p>
  );
}
