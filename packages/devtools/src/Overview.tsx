import { useId } from "react";
import { Timer, ScanLine, CircleCheck, Activity } from "lucide-react";
import type { ExecutionTrace } from "@usex/rule-engine";
import type { Highlights } from "@usex/rule-engine-visualizer";
import { milliseconds } from "./model";

function Trend({ values }: { values: number[] }) {
  const id = useId();
  const low = Math.min(...values);
  const range = Math.max(...values) - low || 1;
  const points = values.map((v, i) => [
    (i * 108) / (values.length - 1),
    37 - (30 * (v - low)) / range,
  ]);
  let d = `M${points[0].join(" ")}`;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [prevX, prevY] = points[i - 1];
    const mid = (x + prevX) / 2;
    d += ` C${[mid, prevY, mid, y, x, y].join(" ")}`;
  }
  return (
    <svg viewBox="-2 0 116 48" className="rd-trend" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L108 48 H0 Z`} fill={`url(#${id})`} />
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle
        cx="108"
        cy={points.at(-1)![1]}
        r="3.5"
        fill="currentColor"
        stroke="var(--sheet)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
function Ring({ value }: { value: number }) {
  return (
    <svg className="rd-ring" viewBox="0 0 54 54" aria-hidden="true">
      <circle cx="27" cy="27" r="22" stroke="var(--track)" />
      <circle
        cx="27"
        cy="27"
        r="22"
        pathLength="100"
        stroke="currentColor"
        strokeLinecap={value ? "round" : "butt"}
        strokeDasharray={`${value} 100`}
        transform="rotate(-90 27 27)"
      />
    </svg>
  );
}
export function Overview({
  traces,
  times,
  coverage,
}: {
  traces: readonly ExecutionTrace[];
  times: number[];
  coverage: Highlights;
}) {
  const count = traces.length;
  const pass = traces.filter((t) => t.result.isPassed).length;
  const visited = [...coverage.values()].filter(
    (item) => item.tone !== "hot",
  ).length;
  const pct = coverage.size ? visited / coverage.size : 0;
  const recent = times.slice(-22);
  const peak = Math.max(...recent, 0.001);
  return (
    <div className="rd-overview" aria-label="All executions">
      <div className="rd-metric">
        <div>
          <span>
            <Activity />
            Executions
          </span>
          <strong>{count}</strong>
        </div>
        <div className="rd-bars" aria-hidden="true">
          {recent.map((n, i) => (
            <i
              key={i}
              style={{ height: `${Math.max(8, (n / peak) * 100)}%` }}
            />
          ))}
        </div>
      </div>
      <div
        className="rd-metric rd-success"
        title={`${pass} passed · ${count - pass} failed`}
      >
        <div>
          <span>
            <CircleCheck />
            Pass rate
          </span>
          <strong>
            {count ? `${Number(((100 * pass) / count).toFixed(1))}%` : "—"}
          </strong>
        </div>
        {!!count && <Ring value={(100 * pass) / count} />}
      </div>
      <div className="rd-metric">
        <div>
          <span>
            <Timer />
            Avg. duration
          </span>
          <strong>
            {count ? (
              <>
                {milliseconds(times.reduce((sum, n) => sum + n, 0) / count)}{" "}
                <small>ms</small>
              </>
            ) : (
              "—"
            )}
          </strong>
        </div>
        {recent.length > 1 && <Trend values={recent} />}
      </div>
      <div
        className="rd-metric rd-cover"
        title={`${visited} of ${
          coverage.size
        } conditions and constraints visited`}
      >
        <div>
          <span>
            <ScanLine />
            Coverage
          </span>
          <strong>{coverage.size ? `${Math.round(pct * 100)}%` : "—"}</strong>
        </div>
        <div aria-hidden="true" className="rd-segments">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} className={i < Math.round(pct * 16) ? "filled" : ""} />
          ))}
        </div>
      </div>
    </div>
  );
}
