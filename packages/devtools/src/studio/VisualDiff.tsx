import { useState } from "react";
import type { ReactNode } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { RuleVisualizer, compareGraphs } from "@usex/rule-engine-visualizer";
import css from "@usex/rule-engine-visualizer/styles?inline";
import { checks } from "@usex/rule-engine-testing/browser";
import type { StudioProps } from "./ui";
import { json } from "../model";
import type { Policy } from "../runtime";
import { historyStore } from "../history";
import { canonical } from "./Duplicates";
export function Candidate({
  policy,
  children,
}: {
  policy?: Policy;
  children: (p: Policy, next: RuleType) => ReactNode;
}) {
  const [raw, setRaw] = useState(() => json(policy?.rule));
  const [saved, setSaved] = useState<Policy[]>([]);
  const [message, setMessage] = useState("");
  if (!policy) return <p>Select a rule</p>;
  let next: RuleType | undefined;
  try {
    const parsed = JSON.parse(raw);
    if (RuleEngine.validate(parsed).isValid) next = parsed;
  } catch {
    /* incomplete */
  }
  return (
    <>
      <label>
        Candidate rule
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} />
      </label>
      <div className="tools">
        <button onClick={() => setRaw(json(policy.rule))}>Reset</button>
        <button
          onClick={async () => {
            try {
              const rows = await historyStore("list");
              setSaved(rows);
              setMessage(rows.length ? "" : "No revisions");
            } catch {
              setMessage("Storage unavailable");
            }
          }}
        >
          Load versions
        </button>
        {message}
        {saved.map((p, i) => (
          <button key={i} onClick={() => setRaw(json(p.rule))}>
            {p.name} · {p.revision}
          </button>
        ))}
      </div>
      {next ? (
        children(policy, next)
      ) : (
        <p role="alert">Enter a valid candidate.</p>
      )}
    </>
  );
}
export function graphDiff(a: RuleType, b: RuleType) {
  const result = compareGraphs(a, b);
  const old = checks(a).leaves;
  for (const { path, check } of checks(b).leaves) {
    const match = old.find((l) => canonical(l.check) === canonical(check));
    if (match && match.path !== path) {
      result.left.set(match.path, {
        tone: "neutral",
        label: `Moved to ${path}`,
      });
      result.right.set(path, {
        tone: "neutral",
        label: `Moved from ${match.path}`,
      });
    }
  }
  return result;
}
export default function VisualDiff({ policy }: StudioProps) {
  return (
    <Candidate policy={policy}>
      {(p, b) => {
        const diff = graphDiff(p.rule, b);
        return (
          <div className="drafts">
            <style>{css}</style>
            {[p.rule, b].map((r, i) => (
              <div key={i} className="graph">
                <RuleVisualizer
                  title={i ? "Candidate" : "Current"}
                  rule={r}
                  highlights={i ? diff.right : diff.left}
                />
              </div>
            ))}
          </div>
        );
      }}
    </Candidate>
  );
}
