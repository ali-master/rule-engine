import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
import { RuleEngine } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import { canonical } from "./Duplicates";
import { json } from "../model";
import { useState } from "react";
import { complexity } from "./Complexity";
import { inconsistent } from "./Inconsistent";
export function health(state: Snapshot, budget: number, weights: number[]) {
  const rows = state.runs.filter((r) => !r.overridden);
  let total = 0;
  let visited = 0;
  let cost = 0;
  let n = 0;
  for (const p of state.policies) {
    if (!RuleEngine.validate(p.rule).isValid) continue;
    const seen = new Set(
      rows
        .filter((r) => r.id === p.id && r.revision === p.revision && !r.error)
        .flatMap((r) => r.trace.steps.map((s) => s.path)),
    );
    const leaves = checks(p.rule).leaves;
    total += leaves.length;
    visited += leaves.filter((x) => seen.has(x.path)).length;
    cost += complexity(p.rule).maintainability;
    n++;
  }
  const comparable = rows.filter(
    (r) =>
      r.input &&
      !r.facts.length &&
      !json([r.input, r.resolved]).includes("[Redacted]"),
  );
  const repeated =
    comparable.length -
    new Set(
      comparable.map((r) =>
        canonical([r.id, r.revision, r.environment, r.input, r.resolved]),
      ),
    ).size;
  const ratio = (a: number, b: number) => (b ? (100 * a) / b : null);
  const values = [
    ratio(rows.filter((r) => r.duration <= budget).length, rows.length),
    ratio(rows.filter((r) => !r.error).length, rows.length),
    ratio(visited, total),
    n ? cost / n : null,
    ratio(repeated - inconsistent(comparable).length, repeated),
  ];
  let sum = 0;
  let w = 0;
  values.forEach((value, i) => {
    if (value !== null) {
      sum += value * weights[i];
      w += weights[i];
    }
  });
  return { values, score: w ? Math.round(sum / w) : null };
}
export default function Health({ state }: StudioProps) {
  const [budget, setBudget] = useState(10);
  const [weights, setWeights] = useState([1, 1, 1, 1, 1]);
  const { values, score } = health(state, budget, weights);
  return (
    <div className="scene health-board">
      <section>
        <small>Decision health · {state.runs.length} calls</small>
        <div className="dial">
          <svg viewBox="0 0 160 160" aria-hidden="true">
            <circle
              cx="80"
              cy="80"
              r="67"
              pathLength="100"
              strokeDasharray="80 100"
            />
            <circle
              cx="80"
              cy="80"
              r="67"
              pathLength="100"
              strokeDasharray={`${(score ?? 0) * 0.8} 100`}
            />
            <circle
              cx="80"
              cy="80"
              r="54"
              pathLength="100"
              strokeDasharray="0.35 1.65"
            />
          </svg>
          <div>
            <strong>{score ?? "—"}</strong>
            <small>out of 100</small>
          </div>
        </div>
        <label>
          Budget ms
          <input
            style={{ width: 88 }}
            type="number"
            min={0}
            value={budget}
            onChange={(e) => setBudget(Math.max(0, +e.target.value))}
          />
        </label>
      </section>
      <div className="factors">
        {[
          "Performance",
          "Reliability",
          "Coverage",
          "Maintainability",
          "Consistency",
        ].map((k, i) => {
          const v = values[i];
          return (
            <div key={k}>
              <div className="heat">
                <span>{k}</span>
                <div className="scale">
                  <div
                    className="barline"
                    style={{ width: `${v ?? 0}%`, opacity: v === null ? 0 : 1 }}
                  />
                </div>
                <b className={v === null ? "" : v < 90 ? "warn" : "ok"}>
                  {v === null ? "N/A" : `${Math.round(v)}%`}
                </b>
              </div>
              <div className="tools">
                <label>
                  Weight {weights[i]}
                  <input
                    aria-label={`${k} weight`}
                    type="range"
                    min={0}
                    max={5}
                    value={weights[i]}
                    onChange={(e) =>
                      setWeights(
                        weights.map((n, j) => (j === i ? +e.target.value : n)),
                      )
                    }
                  />
                </label>
                {v !== null && v < 90 && (
                  <small>
                    Explore{" "}
                    {
                      [
                        "Operator costs",
                        "Incident investigation",
                        "Guided coverage",
                        "Complexity score",
                        "Decision inconsistencies",
                      ][i]
                    }
                  </small>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
