import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { Code } from "../Explorer";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
export function aggregate(rows: readonly Run[], text: string) {
  const q = text.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776));
  const n = Number(
    q.match(/last\s+(\d+)/i)?.[1] ??
      q.match(/(\d+)\s*اجرای/)?.[1] ??
      rows.length,
  );
  const min = q.match(/(\d+(?:\.\d+)?)\s*(?:ms|milliseconds|میلی)/i);
  const data = new Map<
    string,
    {
      id: string;
      calls: number;
      errors: number;
      matches: number;
      totalMs: number;
    }
  >();
  for (const r of rows.slice(-Math.max(n, 1))) {
    if (min && r.duration <= Number(min[1])) continue;
    const row = data.get(r.id) ?? {
      id: r.id,
      calls: 0,
      errors: 0,
      matches: 0,
      totalMs: 0,
    };
    row.calls++;
    row.errors += Number(!!r.error);
    row.matches += Number(!r.error && r.trace.result.isPassed);
    row.totalMs += r.duration;
    data.set(r.id, row);
  }
  return [...data.values()].sort((a, b) => b.errors - a.errors);
}
export default function Analytics({ state, policy, options }: StudioProps) {
  const [question, setQuestion] = useState(
    "Which rules had the most errors in the last 500 calls?",
  );
  const rows = aggregate(state.runs, question);
  return (
    <>
      <textarea
        dir="auto"
        aria-label="Analytics question"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />
      <Code title="Review aggregates" value={rows} />
      {policy && options.assistant && (
        <Job
          label="Interpret statistics"
          run={() =>
            options.assistant!({
              action: "Ask",
              rule: policy.rule,
              question: `${question} Use only this table: ${json(rows)}`,
            })
          }
        />
      )}
    </>
  );
}
