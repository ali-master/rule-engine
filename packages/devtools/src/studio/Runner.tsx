import { useState } from "react";
import { RuleEngine, Evaluator } from "@usex/rule-engine";
import { suites } from "./Record";
import type { Case } from "./Record";
import { canonical } from "./Duplicates";
import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
export async function execute(t: Case, rule = t.rule) {
  try {
    if (!RuleEngine.validate(rule).isValid) throw new Error("Invalid rule");
    const facts = Object.fromEntries(
      Object.entries(t.facts).map(([k, v]) => [k, () => v]),
    );
    const { result } = await new Evaluator().trace(
      rule,
      structuredClone(t.input),
      true,
      facts,
    );
    const passed = Object.entries(t.expected).every(
      ([k, v]) => canonical(Reflect.get(result, k)) === canonical(v),
    );
    return { passed, expected: t.expected, actual: result };
  } catch (e) {
    return { passed: false, error: String(e) };
  }
}
export default function Runner({ recorder }: StudioProps) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof execute>>[]>([]);
  const [busy, setBusy] = useState(false);
  const tests = suites.get(recorder) ?? [];
  return (
    <>
      <div className="tools">
        <button
          disabled={busy || !tests.length}
          onClick={async () => {
            setBusy(true);
            setRows([]);
            for (const t of tests) {
              const result = await execute(t);
              setRows((prev) => [...prev, result]);
              await new Promise((resolve) => setTimeout(resolve, 0));
            }
            setBusy(false);
          }}
        >
          Run {tests.length} cases
        </button>
        <button
          disabled={busy}
          onClick={() => {
            suites.delete(recorder);
            setRows([]);
          }}
        >
          Clear suite
        </button>
        <progress value={rows.length} max={tests.length || 1} />
      </div>
      {tests.map((t, i) => (
        <Code
          key={i}
          title={(rows[i] ? (rows[i].passed ? "✓ " : "× ") : "○ ") + t.name}
          value={rows[i] ?? t.expected}
        />
      ))}
    </>
  );
}
