import type { Run } from "../runtime";
import type { StudioProps } from "./ui";

function median(xs: number[]) {
  xs.sort((a, b) => a - b);
  return (
    (xs[Math.floor(xs.length / 2)] + xs[Math.floor((xs.length - 1) / 2)]) / 2
  );
}

export function drift(rows: readonly Run[], r: Run) {
  const series = rows.filter(
    (x) =>
      x.id === r.id &&
      x.revision === r.revision &&
      x.environment === r.environment,
  );
  const n = Math.min(50, Math.floor(series.length / 2));
  if (n < 5) return;
  const a = series.slice(-2 * n, -n);
  const b = series.slice(-n);
  const rate = (rs: Run[], fn: (x: Run) => boolean) =>
    (100 * rs.filter(fn).length) / n;
  const passed = (r: Run) => !r.error && r.trace.result.isPassed;
  const errors = (r: Run) => !!r.error;
  const measures = [
    { name: "Pass %", before: rate(a, passed), after: rate(b, passed) },
    { name: "Error %", before: rate(a, errors), after: rate(b, errors) },
  ].map((m) => ({ ...m, alert: Math.abs(m.after - m.before) >= 20 }));
  const before = median(a.map((x) => x.duration));
  const after = median(b.map((x) => x.duration));
  measures.push({
    name: "Median ms",
    before,
    after,
    alert: after > before && after >= 2 * before,
  });
  for (const k of new Set(
    [...a, ...b].flatMap((x) => Object.keys(x.input ?? {})),
  )) {
    const values = (rs: Run[]) =>
      rs
        .map((x) => x.input?.[k])
        .filter(
          (v): v is number => typeof v === "number" && Number.isFinite(v),
        );
    const left = values(a);
    const right = values(b);
    if (left.length < 3 || right.length < 3) continue;
    const before = median(left);
    const after = median(right);
    measures.push({
      name: `Input · ${k}`,
      before,
      after,
      alert: Math.abs(after - before) >= Math.max(1, Math.abs(before)) * 0.5,
    });
  }
  return { n, measures };
}

export default function Drift({ state, run }: StudioProps) {
  const result = run && drift(state.runs, run);
  return result ? (
    <>
      <p>
        Previous {result.n} → latest {result.n} · {run?.environment}
      </p>
      {result.measures.map((m) => (
        <div key={m.name} className="row">
          <b className={m.alert ? "warn" : "ok"}>
            {m.alert ? "▲ Shift" : "✓ Stable"}
          </b>
          {m.name}
          <code>
            {m.before.toFixed(2)} → {m.after.toFixed(2)}
          </code>
        </div>
      ))}
    </>
  ) : (
    <p>Capture ten decisions in one environment and revision.</p>
  );
}
