import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { RuleEngine } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import { inconsistent } from "./Inconsistent";
import { suspicious } from "./Suspicious";
export function recommend(r: Run, rows: readonly Run[]) {
  const items = [];
  const same = rows.filter((x) => x.id === r.id && x.revision === r.revision);
  if (r.error) items.push([`Inspect ${r.error}`, "Rules", "Why not?"]);
  if (inconsistent(same).length)
    items.push([
      "Identical inputs diverged",
      "Insights",
      "Decision inconsistencies",
    ]);
  if (!RuleEngine.validate(r.rule).isValid)
    return [...items, ["Invalid definition", "Rules", "Validation"]];
  if (suspicious(r.rule, r).length)
    items.push([
      "Check operand types and bounds",
      "Insights",
      "Suspicious conditions",
    ]);
  if (!r.input)
    items.push(["Enable recording.captureInputs", "Settings", "Privacy"]);
  const seen = new Set(same.flatMap((x) => x.trace.steps.map((s) => s.path)));
  if (checks(r.rule).leaves.some((x) => !seen.has(x.path)))
    items.push(["Exercise unvisited checks", "Insights", "Guided coverage"]);
  if (!items.length)
    items.push(["Save this baseline", "Sessions", "Record as test"]);
  return items;
}
export default function Recommend({ run, state, open }: StudioProps) {
  return run ? (
    <div className="deck">
      {recommend(run, state.runs).map(([reason, tab, tool]) => (
        <button key={reason} onClick={() => open(tab)}>
          {reason}
          <small>
            {tab} → {tool}
          </small>
        </button>
      ))}
    </div>
  ) : (
    <p>Select a decision</p>
  );
}
