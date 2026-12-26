import { summary } from "./Monitor";
import { milliseconds, layout, display } from "./model";
import type { Run } from "./runtime";
export function hotspots(runs: readonly Run[]) {
  const entries = new Map<
    string,
    { key: string; count: number; ms: number; previous: number; last: number }
  >();
  function add(key: string, ms: number) {
    const item = entries.get(key) ?? {
      key,
      count: 0,
      ms: 0,
      previous: 0,
      last: 0,
    };
    item.count++;
    item.ms += ms;
    item.previous = item.last;
    item.last = ms;
    entries.set(key, item);
  }
  const seen = new Set<string>();
  for (const run of runs) {
    const batch =
      run.batch &&
      [run.environment, run.instance, run.at, run.batch.id].join(":");
    if (!batch || !seen.has(batch)) {
      add(`Rule · ${run.name}`, run.duration);
      add("Mutations", run.mutationMs);
      if (batch) seen.add(batch);
    }
    for (const fact of run.facts) add(`Fact · ${fact.name}`, fact.durationMs);
    for (const step of run.trace.steps)
      if (step.kind === "constraint")
        add(`Operator · ${step.operator}`, step.durationMs);
  }
  return [...entries.values()].sort((a, b) => b.ms - a.ms);
}
export function Profiler({
  runs,
  run,
  threshold,
}: {
  runs: readonly Run[];
  run?: Run;
  threshold: number;
}) {
  const stats = summary(runs);
  const items = hotspots(runs);
  const flame = run && layout(run.trace);
  return (
    <>
      <h2>
        Performance <small>{stats.cache} cache hits</small>
      </h2>
      <div className="tools">
        {[
          ["P50", stats.p50],
          ["P95", stats.p95],
          ["P99", stats.p99],
          ["Mean", stats.mean],
        ].map(([label, v]) => (
          <div key={label} className="card">
            {label} <strong>{milliseconds(Number(v))} ms</strong>
          </div>
        ))}
      </div>
      {flame && !!flame.spans.length && (
        <>
          <h4>{run?.name} · execution flame graph</h4>
          <div className="flame">
            {flame.spans.map(({ step, start }, i) => {
              const title = `${display(step)} · ${milliseconds(step.durationMs)} ms`;
              return (
                <div
                  key={step.path}
                  title={title}
                  className={step.durationMs >= threshold ? "hot" : step.kind}
                  style={{
                    gridRow: step.path.split(".").length,
                    marginInlineStart: `${(start * 100) / (flame.elapsed || 1)}%`,
                    width: `${(step.durationMs * 100) / (flame.elapsed || 1)}%`,
                    zIndex: i,
                  }}
                >
                  {title}
                </div>
              );
            })}
          </div>
        </>
      )}
      <h4>Hotspots · total time and calls</h4>
      {items.map((item) => (
        <div key={item.key} className="heat">
          <span>{item.key}</span>
          <div className="lane">
            <b style={{ width: `${(item.ms * 100) / (items[0].ms || 1)}%` }} />
          </div>
          <code>
            {milliseconds(item.ms)} ms · {item.count}×
          </code>
          {item.previous > 0 &&
            item.last > item.previous * 1.5 &&
            item.last >= threshold && (
              <small className="bad">↑ Regression</small>
            )}
        </div>
      ))}
      <small>
        Hover spans for duration. Times overlap across categories. Regression
        compares the last two calls above the slow threshold.
      </small>
    </>
  );
}
