import { useState } from "react";
import type { StudioProps } from "./ui";
import { Job } from "./ui";
import { evaluateQuality } from "../quality";
import { json } from "../model";
export default function Gates({ state }: StudioProps) {
  const [raw, setRaw] = useState(() =>
    json({
      minimumCoverage: 90,
      maximumComplexity: 15,
      maximumExecutionTime: "5ms",
      allowUnreachableBranches: false,
      allowContradictions: false,
      minimumMutationScore: 80,
    }),
  );
  return (
    <>
      <p>
        Check {state.runs.length} captured runs by revision · remove
        minimumMutationScore for sessions without inputs.
      </p>
      <textarea
        aria-label="Quality gates"
        style={{ minHeight: 180 }}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <Job
        label="Evaluate quality gates"
        run={() => evaluateQuality(state.runs, JSON.parse(raw))}
      />
    </>
  );
}
