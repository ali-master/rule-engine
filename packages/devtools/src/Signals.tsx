import { useId } from "react";
import {
  Timer,
  GitBranch,
  Database,
  ArrowUpRight,
  Activity,
} from "lucide-react";
import type { Run } from "./runtime";
import { milliseconds, display } from "./model";
import type { TraceStep } from "@usex/rule-engine";
export function wave(values: number[]) {
  const max = Math.max(0.001, ...values);
  return values.map((value, i) => ({
    x: values.length === 1 ? 150 : 6 + (288 * i) / (values.length - 1),
    y: 58 - (49 * value) / max,
  }));
}
export function Signals({
  runs,
  stats,
  inspect,
}: {
  runs: readonly Run[];
  stats: ReturnType<typeof import("./Monitor").summary>;
  inspect: (k: string) => void;
}) {
  const id = useId();
  const recent = runs.slice(-64);
  const points = wave(recent.map((r) => r.duration));
  const path = points
    .map(({ x, y }, i) => (i ? `L${x} ${y}` : `M${x} ${y}`))
    .join(" ");
  const pct = (n: number) => (100 * n) / runs.length;
  const passed = pct(stats.matched);
  return (
    <section className="signals">
      <div className="pulsePlot">
        <div className="caption">
          <Activity />
          Execution time <small>Last {recent.length}</small>
        </div>
        <div className="statLine">
          <strong>
            {milliseconds(stats.mean)}
            <small> ms avg</small>
          </strong>
          <span>P95 · {milliseconds(stats.p95)} ms</span>
        </div>
        <div className="pulseField" aria-label="Recent durations">
          <svg
            viewBox="0 0 300 64"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={id} x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".45" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <path
              d={`${path} L${points.at(-1)?.x} 64 L${points[0]?.x} 64 Z`}
              fill={`url(#${id})`}
            />
            <path
              d={path}
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
          {recent.map((r, i) => (
            <button
              key={r.key}
              className={
                r.error ? "bad" : r.trace.result.isPassed ? "ok" : "warn"
              }
              title={`${r.name} · ${milliseconds(r.duration)} ms`}
              style={{
                left: `${points[i].x / 3}%`,
                top: `${points[i].y / 0.64}%`,
              }}
              onClick={() => inspect(r.key)}
            />
          ))}
        </div>
      </div>
      <div className="mix">
        <div className="caption">
          <GitBranch />
          Decisions <small>{runs.length} total</small>
        </div>
        <div className="mixBody">
          <div
            className="ring"
            style={{
              background: `conic-gradient(var(--mint) ${
                passed
              }%,var(--amber) 0 ${100 - pct(stats.errors)}%,var(--bad) 0)`,
            }}
          >
            <div>
              <strong>{Math.round(passed)}%</strong>
              <small>Match rate</small>
            </div>
          </div>
          <div>
            {["Matched", "Fallback", "Errors"].map((label, i) => (
              <div key={label} className="legend">
                <b className={["ok", "warn", "bad"][i]} />
                {label}
                <strong>
                  {[stats.matched, stats.fallback, stats.errors][i]}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="vitals">
        {[
          ["Executions", runs.length],
          ["P99 latency", `${milliseconds(stats.p99)} ms`],
          ["Cache hits", stats.cache],
        ].map(([label, v], i) => {
          const Icon = [ArrowUpRight, Timer, Database][i];
          return (
            <div key={label}>
              <Icon />
              <small>{label}</small>
              <strong>{v}</strong>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export function Ribbon({
  steps,
  index,
  move,
}: {
  steps: TraceStep[];
  index?: number;
  move?: (i: number) => void;
}) {
  return (
    <div className="ribbon" aria-label="Decision path">
      {steps.map((s, i) => {
        const text = `${i + 1} · ${display(s)} · ${
          s.isPassed ? "Passed" : "Failed"
        }`;
        return move ? (
          <button
            key={i}
            title={text}
            aria-pressed={i === index}
            onClick={() => move(i)}
            className={s.isPassed ? "ok" : "warn"}
          >
            {i + 1}
          </button>
        ) : (
          <span title={text} key={i} className={s.isPassed ? "ok" : "warn"}>
            {i + 1} {display(s)}
          </span>
        );
      })}
    </div>
  );
}
