import { useState } from "react";
import type { StudioProps } from "./ui";
import type { Constraint } from "@usex/rule-engine";
import { RuleEngine } from "@usex/rule-engine";

import { json } from "../model";
import type { Run } from "../runtime";
import { watchStore, watchMatch } from "../watch";
export { watchMatch };
export default function Watches({ recorder, state, inspect }: StudioProps) {
  const [raw, setRaw] = useState(() =>
    json(
      watchStore.get(recorder) ?? {
        field: "total",
        operator: "greater-than",
        value: 100,
      },
    ),
  );
  const [hits, setHits] = useState<Run[]>([]);
  const [error, setError] = useState("");
  async function arm() {
    try {
      const constraint: Constraint = JSON.parse(raw);
      if (!RuleEngine.validate({ conditions: { and: [constraint] } }).isValid)
        throw new Error("Invalid constraint");
      const rows = state.runs.slice(-50);
      const flags = await Promise.all(
        rows.map((r) => watchMatch(r, constraint)),
      );
      watchStore.set(recorder, constraint);
      setHits(rows.filter((_, i) => flags[i]));
      setError("Watching new runs");
    } catch (e) {
      setError(String(e));
    }
  }
  return (
    <>
      <textarea
        aria-label="Watch constraint"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <div className="tools">
        <button onClick={arm}>Arm watch</button>
        <button
          onClick={() => {
            watchStore.delete(recorder);
            setError("Disarmed");
            setHits([]);
          }}
        >
          Disarm
        </button>
        {error}
      </div>
      {hits.map((r) => (
        <button key={r.key} onClick={() => inspect(r.key)}>
          #{r.key} · {r.name}
        </button>
      ))}
    </>
  );
}
