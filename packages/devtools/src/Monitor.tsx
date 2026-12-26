import { useState } from "react";
import { milliseconds } from "./model";
import type { Run } from "./runtime";
import { Outcome } from "./Explorer";
export function summary(runs: readonly Run[]) {
  const batches = new Set<string>();
  const times: number[] = [];
  let hits = 0;
  let misses = 0;
  let matched = 0;
  let errors = 0;
  for (const r of runs) {
    if (r.error) errors++;
    else if (r.trace.result.isPassed) matched++;
    if (r.batch) {
      const key = [r.environment, r.instance, r.at, r.batch.id].join(":");
      if (batches.has(key)) continue;
      batches.add(key);
    }
    times.push(r.duration);
    if (r.cache === "hit") hits++;
    if (r.cache === "miss") misses++;
  }
  times.sort((a, b) => a - b);
  const pct = (q: number) => times[Math.ceil(q * times.length) - 1] ?? 0;
  return {
    matched,
    errors,
    fallback: runs.length - errors - matched,
    mean: times.reduce((a, b) => a + b, 0) / (times.length || 1),
    p50: pct(0.5),
    p95: pct(0.95),
    p99: pct(0.99),
    cache:
      hits + misses ? `${Math.round((100 * hits) / (hits + misses))}%` : "Off",
  };
}
export function Monitor({
  runs,
  timeline,
  inspect,
  threshold,
}: {
  runs: readonly Run[];
  timeline: boolean;
  inspect: (key: string) => void;
  threshold: number;
}) {
  const [filter, setFilter] = useState("All");
  const [zoom, setZoom] = useState(1);
  const [top, setTop] = useState(0);
  const rows = timeline
    ? [...runs]
        .reverse()
        .filter(
          (r) =>
            filter === "All" ||
            (filter === "Slow" && r.duration >= threshold) ||
            (filter === "Errors" && r.error) ||
            (filter === "Matched" && !r.error && r.trace.result.isPassed) ||
            (filter === "Fallback" && !r.error && !r.trace.result.isPassed),
        )
    : runs.slice(-8).reverse();
  const start = timeline ? Math.max(0, Math.floor(top / 40) - 5) : 0;
  const first = rows.reduce((n, r) => Math.min(n, r.at), Infinity);
  const last = rows.reduce((n, r) => Math.max(n, r.at + r.duration), 0);
  const span = Math.max(0.001, last - first);
  const stats = summary(runs);
  const chart = runs.slice(-64);
  const max = Math.max(0.01, ...chart.map((r) => r.duration));
  return (
    <>
      {timeline ? (
        <div className="tools">
          {["All", "Matched", "Fallback", "Errors", "Slow"].map((name) => (
            <button
              key={name}
              aria-pressed={name === filter}
              onClick={() => {
                setFilter(name);
                setTop(0);
              }}
            >
              {name}
            </button>
          ))}
          <label>
            Zoom{" "}
            <input
              type="range"
              min={1}
              max={10}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
        </div>
      ) : (
        <>
          <section className="metrics">
            {[
              ["Executions", runs.length],
              [
                "Match rate",
                `${Math.round((stats.matched * 100) / runs.length)}%`,
              ],
              ["Fallback", stats.fallback],
              ["Errors", stats.errors],
              ["Average", `${milliseconds(stats.mean)} ms`],
              ["Cache hits", stats.cache],
            ].map(([label, n]) => (
              <div className="card" key={label}>
                <small>{label}</small>
                <strong>{n}</strong>
              </div>
            ))}
          </section>
          <div className="chart card" aria-label="Recent durations">
            {chart.map((r) => (
              <button
                key={r.key}
                title={`${r.name} · ${milliseconds(r.duration)} ms`}
                onClick={() => inspect(r.key)}
                className={
                  r.error ? "bad" : r.trace.result.isPassed ? "ok" : "warn"
                }
                style={{ height: `${6 + (94 * r.duration) / max}%` }}
              />
            ))}
          </div>
          <h4>Recent executions · P95 {milliseconds(stats.p95)} ms</h4>
        </>
      )}
      <div
        className="waterfall"
        key={filter}
        onScroll={(e) => setTop(e.currentTarget.scrollTop)}
      >
        <div
          style={{
            height: 40 * rows.length,
            width: `${zoom * 100}%`,
            minWidth: timeline ? 610 : 360,
            paddingTop: start * 40,
          }}
        >
          {rows.slice(start, start + 50).map((r) => (
            <button className="row" key={r.key} onClick={() => inspect(r.key)}>
              <span>{r.name}</span>
              <Outcome run={r} />
              {timeline && (
                <>
                  <small>{new Date(r.at).toLocaleTimeString()}</small>
                  <div className="lane">
                    <b
                      style={{
                        marginInlineStart: `${((r.at - first) * 100) / span}%`,
                        width: `${Math.max(0.5, (r.duration * 100) / span)}%`,
                      }}
                    />
                  </div>
                </>
              )}
              <code className={r.duration >= threshold ? "warn" : ""}>
                {milliseconds(r.duration)} ms
              </code>
            </button>
          ))}
        </div>
      </div>
      {!rows.length && <p>No executions match this filter.</p>}
    </>
  );
}
