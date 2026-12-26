import { useState, Suspense, lazy } from "react";
import { RuleEngine, Evaluator } from "@usex/rule-engine";
import type { RuleType, ExecutionTrace } from "@usex/rule-engine";
import type { Run, Policy } from "./runtime";
import { json } from "./model";
import { Code } from "./Explorer";
const Builder = lazy(() => import("./Builder"));
export function changes(a: unknown, b: unknown, path = "$"): string[] {
  if (Object.is(a, b)) return [];
  if (
    a &&
    b &&
    typeof a === "object" &&
    typeof b === "object" &&
    Array.isArray(a) === Array.isArray(b)
  ) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].flatMap((k) =>
      changes(
        Object.hasOwn(a, k) ? Reflect.get(a, k) : undefined,
        Object.hasOwn(b, k) ? Reflect.get(b, k) : undefined,
        `${path}.${k}`,
      ),
    );
  }
  return [`${path}   ${json(a)} → ${json(b)}`];
}
function parse(raw: string): RuleType {
  const rule = JSON.parse(raw);
  if (!RuleEngine.validate(rule).isValid)
    throw new Error("Check rule conditions, operators and values");
  return rule;
}
export async function simulate(raw: string, data: string) {
  const input = JSON.parse(data);
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Enter a JSON object for input");
  return new Evaluator().trace(parse(raw), input, true);
}
function comparable(run: Run) {
  return {
    rule: run.rule,
    input: run.input,
    result: run.trace.result,
    decisions: run.trace.steps.map(({ path, isPassed }) => ({
      path,
      isPassed,
    })),
  };
}
export function Playground({
  policy,
  run,
  runs,
}: {
  policy: Policy;
  run?: Run;
  runs: readonly Run[];
}) {
  const [base, setBase] = useState(run);
  const [raw, setRaw] = useState(json(policy.rule));
  const [input, setInput] = useState(json(run?.resolved ?? run?.input ?? {}));
  const [draft, setDraft] = useState<RuleType>();
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExecutionTrace>();
  const [diff, setDiff] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  function reset() {
    setError("");
    setResult(undefined);
    setDiff([]);
    setDraft(undefined);
  }
  async function execute(edit = false) {
    reset();
    try {
      if (edit) {
        setDraft(parse(raw));
        return;
      }
      setBusy(true);
      const output = await simulate(raw, input);
      setResult(output);
      setDiff(
        changes(
          {
            rule: base?.rule ?? policy.rule,
            input: base?.resolved ?? base?.input,
            result: base?.trace.result,
          },
          { rule: parse(raw), input: JSON.parse(input), result: output.result },
        ),
      );
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>What if · {policy.name}</h2>
      <p>
        Local draft · no app providers or mutations. Replace masked values
        before running.
      </p>
      <div className="tools">
        <button disabled={busy} onClick={() => execute()}>
          Run sandbox
        </button>
        <button disabled={busy} onClick={() => execute(true)}>
          Open in Builder
        </button>
        <button
          disabled={busy}
          onClick={() => {
            reset();
            setBase(run);
            setRaw(json(policy.rule));
            setInput(json(run?.resolved ?? run?.input ?? {}));
          }}
        >
          Reset from selection
        </button>
      </div>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      {draft ? (
        <Suspense fallback="Loading Builder…">
          <Builder
            rule={draft}
            apply={(value) => {
              setRaw(json(value));
              reset();
            }}
          />
        </Suspense>
      ) : (
        <div className="drafts">
          {[raw, input].map((v, i) => (
            <label key={i}>
              {i ? "Input" : "Rule"}
              <textarea
                spellCheck={false}
                disabled={busy}
                value={v}
                onChange={(e) => {
                  reset();
                  (i ? setInput : setRaw)(e.target.value);
                }}
              />
            </label>
          ))}
        </div>
      )}
      {result && (
        <div className="card">
          <strong className={result.result.isPassed ? "ok" : "warn"}>
            {result.result.isPassed ? "Matched" : "Fallback"} ·{" "}
            {json(result.result.value)}
          </strong>
          <pre>{diff.join("\n") || "No changes"}</pre>
          <Code title="Sandbox trace" value={result.steps} />
        </div>
      )}
      {base && (
        <>
          <h3>Compare with #{base.key}</h3>
          {runs
            .slice(-100)
            .reverse()
            .filter((r) => r.key !== base.key)
            .map((r) => (
              <details key={r.key}>
                <summary>
                  #{r.key} · {r.environment} · {r.name} ·{" "}
                  {(r.duration - base.duration).toFixed(2)} ms
                </summary>
                <Delta a={base} b={r} />
              </details>
            ))}
        </>
      )}
    </>
  );
}
function Delta({ a, b }: { a: Run; b: Run }) {
  return (
    <pre>
      {changes(comparable(a), comparable(b)).join("\n") || "No changes"}
    </pre>
  );
}
