import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { canonical } from "./Duplicates";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
import { readSession } from "../session";
export function firstChange(a: Run[], b: Run[]) {
  function index(rows: Run[]) {
    const seq = new Map<string, number>();
    return new Map(
      rows.map((r) => {
        const key = json([r.correlationId, r.id]);
        const n = (seq.get(key) ?? 0) + 1;
        seq.set(key, n);
        return [
          key + n,
          {
            id: r.id,
            n,
            outcome: r.trace.result,
            error: r.error,
            steps: r.trace.steps.map((s) => [s.path, s.isPassed]),
          },
        ] as const;
      }),
    );
  }
  const left = index(a);
  const right = index(b);
  for (const key of new Set([...left.keys(), ...right.keys()]))
    if (canonical(left.get(key)) !== canonical(right.get(key)))
      return {
        before: left.get(key) ?? "Missing",
        after: right.get(key) ?? "Missing",
      };
  return "Equivalent recorded decisions";
}
export default function Cross(_props: StudioProps) {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  return (
    <>
      <div className="drafts">
        <label>
          Baseline
          <textarea value={left} onChange={(e) => setLeft(e.target.value)} />
        </label>
        <label>
          Candidate
          <textarea value={right} onChange={(e) => setRight(e.target.value)} />
        </label>
      </div>
      <Job
        label="Find first change"
        run={() => firstChange(readSession(left), readSession(right))}
      />
    </>
  );
}
