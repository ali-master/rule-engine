import { useState } from "react";
import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
import type { Run } from "../runtime";
import { json } from "../model";
export function evidence(
  rows: readonly Run[],
  active: Run | undefined,
  include: string[],
) {
  return {
    trace: include.includes("Trace") ? active?.trace : undefined,
    history: include.includes("History")
      ? rows.slice(-10).map((r) => ({
          key: r.key,
          ms: r.duration,
          passed: r.trace.result.isPassed,
        }))
      : undefined,
    errors: include.includes("Errors")
      ? rows
          .filter((r) => r.error)
          .slice(-10)
          .map((r) => r.error)
      : undefined,
  };
}
export default function Chat({ policy, state, run, options }: StudioProps) {
  const [include, setInclude] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  if (!policy || !options.assistant) return <p>Select a policy</p>;
  const question = json({
    question: text,
    turns: turns.slice(-4),
    context: evidence(
      state.runs.filter((r) => r.id === policy.id),
      run,
      include,
    ),
  });
  return (
    <>
      {turns.map((s, i) => (
        <pre key={i}>{s}</pre>
      ))}
      <textarea
        aria-label="Ask about this rule"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="tools">
        {["Trace", "History", "Errors"].map((k) => (
          <button
            key={k}
            aria-pressed={include.includes(k)}
            onClick={() =>
              setInclude(
                include.includes(k)
                  ? include.filter((v) => v !== k)
                  : [...include, k],
              )
            }
          >
            {k}
          </button>
        ))}
      </div>
      <Code title="Review payload" value={{ rule: policy.rule, question }} />
      <div className="tools">
        <button
          disabled={busy || !text.trim()}
          onClick={async () => {
            setBusy(true);
            try {
              const result = await options.assistant!({
                action: "Ask",
                rule: structuredClone(policy.rule),
                question,
              });
              setTurns([...turns, `${text}\n${json(result)}`]);
              setText("");
            } catch {
              setTurns([...turns, "Provider unavailable"]);
            } finally {
              setBusy(false);
            }
          }}
        >
          Send selected context
        </button>
        <button disabled={busy} onClick={() => setTurns([])}>
          Clear
        </button>
      </div>
    </>
  );
}
