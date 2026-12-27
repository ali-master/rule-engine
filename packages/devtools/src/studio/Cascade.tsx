import type { StudioProps } from "./ui";
import { useSyncExternalStore } from "react";
import { network } from "../network";
import type { Run } from "../runtime";
export function waterfall(
  rows: readonly Run[],
  requests: readonly { method: string; at: number; ms: number; path: string }[],
) {
  const lanes = rows
    .flatMap((r) => [
      { name: r.name, at: r.at, ms: r.duration },
      ...(r.mutationMs
        ? [
            {
              name: `${r.mutationOffset == null ? "~ " : ""}Mutation`,
              at: r.at + (r.mutationOffset ?? 0),
              ms: r.mutationMs,
            },
          ]
        : []),
      ...r.facts.map((f) => ({
        name: `${f.offset == null ? "~ " : ""}Fact · ${f.name}`,
        at: r.at + (f.offset ?? 0),
        ms: f.durationMs,
      })),
    ])
    .concat(
      requests.map((r) => ({
        name: `${r.method} ${r.path}`,
        at: r.at,
        ms: r.ms,
      })),
    )
    .sort((a, b) => a.at - b.at);
  const start = lanes[0]?.at ?? 0;
  const end = lanes.reduce((v, r) => Math.max(v, r.at + r.ms), start + 0.001);
  return lanes.map((r) => ({
    ...r,
    left: (100 * (r.at - start)) / (end - start),
    width: (100 * r.ms) / (end - start),
  }));
}
export default function Cascade({ state, recorder }: StudioProps) {
  const feed = network(recorder);
  const req = useSyncExternalStore(feed.subscribe, feed.rows);
  return (
    <div className="scene">
      <small>Start → finish · ms</small>
      {waterfall(state.runs.slice(-60), req.slice(0, 60)).map((r, i) => (
        <div key={i} className="heat">
          <span>{r.name}</span>
          <div className="scale">
            <div
              className="barline"
              style={{ marginLeft: `${r.left}%`, width: `${r.width}%` }}
            />
          </div>
          <code>{r.ms.toFixed(2)}</code>
        </div>
      ))}
    </div>
  );
}
