import { useState } from "react";
import type { Run, Recorder } from "../runtime";
import { Code } from "../Explorer";
import { json } from "../model";
import type { StudioProps } from "./ui";
export function fixture(r: Run) {
  const input = r.resolved ?? r.input;
  if (!input || r.error || r.overridden)
    throw new Error("Select an unmodified successful call with captured input");
  const facts = Object.fromEntries(
    r.trace.steps
      .filter((s) => s.field?.startsWith("@fact:") && s.actual !== undefined)
      .map((s) => [s.field!.slice(6), s.actual]),
  );
  return structuredClone({
    name: `${r.name} #${r.key}`,
    id: r.id,
    revision: r.revision,
    rule: r.rule,
    input,
    facts,
    expected: {
      isPassed: r.trace.result.isPassed,
      ...(r.trace.result.value === undefined
        ? {}
        : { value: r.trace.result.value }),
    },
  });
}
export type Case = ReturnType<typeof fixture>;
export const suites = new WeakMap<Recorder, Case[]>();
export function source(t: Case) {
  return `import { it, expect } from "vitest";\nimport { Evaluator, RuleEngine } from "@usex/rule-engine";\nconst t = JSON.parse(${JSON.stringify(
    JSON.stringify(t),
  )});\nit(t.name, async () => {\n  const facts = Object.fromEntries(Object.entries(t.facts).map(([k,v])=>[k,()=>v]));\n  expect(RuleEngine.validate(t.rule).isValid).toBe(true);const trace = await new Evaluator().trace(t.rule,t.input,true,facts);\n  expect(trace.result).toMatchObject(t.expected);\n});`;
}
export default function RecordTest({ run, recorder }: StudioProps) {
  if (!run || run.error || run.overridden || !run.input)
    return <p>Capture a successful execution with inputs first.</p>;
  return <Editor key={run.key} initial={fixture(run)} recorder={recorder} />;
}
function Editor({ initial, recorder }: { initial: Case; recorder: Recorder }) {
  const [raw, setRaw] = useState(() => json(initial.expected));
  const [message, setMessage] = useState("");
  let item: Case | undefined;
  try {
    const expected = JSON.parse(raw);
    if (typeof expected?.isPassed === "boolean")
      item = { ...initial, expected };
  } catch {
    /* editing */
  }
  return (
    <>
      <Code title="Fixture & provider stubs" value={initial} />
      <label>
        Expected result
        <textarea
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value);
            setMessage("");
          }}
        />
      </label>
      <button
        disabled={!item}
        onClick={() => {
          if (!item) return;
          suites.set(recorder, [...(suites.get(recorder) ?? []), item]);
          setMessage("Saved to runner");
        }}
      >
        Add test
      </button>
      {message}
      {item ? (
        <Code title="Copy Vitest" value={source(item)} />
      ) : (
        <p>Supply a boolean isPassed.</p>
      )}
    </>
  );
}
