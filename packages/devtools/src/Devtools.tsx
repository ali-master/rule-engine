import { useState, useRef, useMemo, useId, useEffect } from "react";
import {
  X,
  Workflow,
  Waypoints,
  Sun,
  SkipForward,
  SkipBack,
  Play,
  Pause,
  Moon,
  Minimize,
  History,
  GitFork,
  Filter,
  Expand,
  CircleX,
  CircleCheck,
  Check,
  ChartNoAxesGantt,
  BugPlay,
} from "lucide-react";
import {
  RuleVisualizer,
  RuleDebugger,
  heatmap,
  executionStats,
  coverageMap,
} from "@usex/rule-engine-visualizer";
import type {
  RuleType,
  ExecutionTrace,
  CriteriaObject,
} from "@usex/rule-engine";
import { Overview } from "./Overview";
import { Outcome, Inspector } from "./Inspector";
import { milliseconds, layout, display } from "./model";

export interface RuleDevtoolsProps {
  rule: RuleType;
  input: CriteriaObject;
  traces: readonly ExecutionTrace[];
  title?: string;
  defaultTheme?: "light" | "dark";
}
type Mode = "Timing" | "Statistics" | "Coverage";
const modes: Mode[] = ["Timing", "Statistics", "Coverage"];
function ViewOptions({
  label,
  value,
  options,
  onChange,
}: {
  value: string;
  label: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  const nameId = useId();
  return (
    <div className="rd-switch re-segment" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            form=""
            autoComplete="off"
            name={nameId}
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {option === "Timeline" ? (
            <ChartNoAxesGantt />
          ) : option === "Graph" ? (
            <GitFork />
          ) : null}
          {option}
        </label>
      ))}
    </div>
  );
}
function traceName(i: number) {
  return `Trace #${String(i + 1).padStart(3, "0")}`;
}
function Workspace({
  rule,
  traces,
  index,
  dark,
}: {
  rule: RuleType;
  traces: readonly ExecutionTrace[];
  index: number;
  dark: boolean;
}) {
  const trace = traces[index];
  const { spans, elapsed, slowest } = useMemo(() => layout(trace), [trace]);
  const [cursor, setCursor] = useState<number>();
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [view, setView] = useState("Timeline");
  const [mode, setMode] = useState<Mode>("Timing");
  const last = spans.length - 1;
  const failure = trace.result.isPassed
    ? -1
    : spans.findIndex(
        ({ step }) => step.kind === "constraint" && !step.isPassed,
      );
  const frame = Math.min(cursor ?? (failure < 0 ? slowest : failure), last);
  const step = spans[frame]?.step;
  const listRef = useRef<HTMLDivElement>(null);
  const graph = view === "Graph";
  const highlights = useMemo(() => {
    if (!graph) return;
    if (mode === "Coverage") return coverageMap(rule, traces);
    if (mode === "Statistics") return executionStats(traces);
    return heatmap(trace);
  }, [graph, mode, rule, traces, trace]);
  useEffect(() => {
    if (!playing || frame >= last) return;
    const timer = setTimeout(() => {
      setCursor(frame + 1);
      if (frame + 1 === last) setPlaying(false);
    }, 1000 / speed);
    return () => clearTimeout(timer);
  }, [playing, frame, last, speed]);
  useEffect(() => {
    const parent = listRef.current;
    const row = parent?.children[frame] as HTMLElement | undefined;
    if (!parent || !row) return;
    if (
      row.offsetTop < parent.scrollTop ||
      row.offsetTop + row.offsetHeight > parent.scrollTop + parent.clientHeight
    )
      parent.scrollTop =
        row.offsetTop - (parent.clientHeight - row.offsetHeight) / 2;
  }, [frame, view, trace]);
  function jump(n: number) {
    setPlaying(false);
    setCursor(n);
  }
  return (
    <>
      <div className="rd-center">
        <div className="rd-heading">
          <h3>{traceName(index)}</h3>
          <Outcome passed={trace.result.isPassed} />
          <ViewOptions
            label="Trace view"
            options={["Timeline", "Graph"]}
            value={view}
            onChange={(v) => {
              setPlaying(false);
              setView(v);
            }}
          />
        </div>
        {graph ? (
          <div className="rd-graph">
            <ViewOptions
              label="Graph mode"
              options={modes}
              value={mode}
              onChange={(v) => setMode(v as Mode)}
            />
            <RuleVisualizer
              key={String(dark)}
              theme={dark ? "dark" : "light"}
              rule={rule}
              title="Decision graph"
              highlights={highlights}
              trace={mode === "Timing" ? trace : undefined}
              onNodeSelect={(path) => {
                const n = spans.findIndex((s) => s.step.path === path);
                if (n >= 0) jump(n);
              }}
            />
          </div>
        ) : (
          <>
            <div className="rd-grid rd-axis">
              <span>
                Execution steps <b>{spans.length}</b>
              </span>
              <span
                className="rd-scale"
                title="Estimated relative time in milliseconds from recorded durations"
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <span key={n}>
                    {n === 0 ? "0" : Number(((elapsed * n) / 4).toFixed(2))}
                  </span>
                ))}
              </span>
              <span>ms</span>
            </div>
            <div className="rd-rows" ref={listRef} aria-label="Execution steps">
              {spans.map(({ step: s, start, end }, i) => (
                <button
                  type="button"
                  className={`rd-grid rd-step ${s.kind}`}
                  key={s.path}
                  aria-pressed={frame === i}
                  onClick={() => jump(i)}
                  title={`${s.path} · ${milliseconds(s.durationMs)} ms`}
                >
                  <span className="rd-field">
                    <span className="rd-index">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {s.isPassed ? (
                      <CircleCheck className="rd-pass" aria-label="Passed" />
                    ) : (
                      <CircleX className="rd-fail" aria-label="Failed" />
                    )}
                    <span>{display(s)}</span>
                  </span>
                  <span className="rd-track">
                    {elapsed > 0 && end > start && (
                      <i
                        className={s.isPassed ? "" : "rd-rejected"}
                        style={{
                          left: `${Math.min(99, (100 * start) / elapsed)}%`,
                          width: `${((end - start) / elapsed) * 100}%`,
                        }}
                      />
                    )}
                  </span>
                  <span className="rd-time">{milliseconds(s.durationMs)}</span>
                </button>
              ))}
              {!spans.length && <p>No steps recorded</p>}
            </div>
            <div className="rd-player" aria-label="Trace replay">
              <button
                className="rd-icon"
                type="button"
                disabled={frame <= 0}
                title="Previous step"
                aria-label="Previous step"
                onClick={() => jump(frame - 1)}
              >
                <SkipBack />
              </button>
              <button
                className="rd-play"
                type="button"
                title={playing ? "Pause" : "Play trace"}
                aria-label={playing ? "Pause" : "Play trace"}
                disabled={last < 1}
                onClick={() => {
                  if (frame === last || cursor === undefined) setCursor(0);
                  setPlaying(!playing);
                }}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <button
                className="rd-icon"
                type="button"
                disabled={frame >= last}
                title="Next step"
                aria-label="Next step"
                onClick={() => jump(frame + 1)}
              >
                <SkipForward />
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(1, last)}
                disabled={last < 1}
                value={Math.max(frame, 0)}
                aria-label="Replay step"
                onChange={(e) => jump(e.currentTarget.valueAsNumber)}
              />
              <output>
                {frame + 1} / {last + 1}
              </output>
              <button
                type="button"
                className="rd-speed"
                aria-label={`Replay speed ${speed}×`}
                onClick={() =>
                  setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)
                }
              >
                {speed}×
              </button>
            </div>
          </>
        )}
      </div>
      <Inspector rule={rule} trace={trace} step={step} />
    </>
  );
}
export function RuleDevtools({
  rule,
  input,
  traces,
  title,
  defaultTheme = "light",
}: RuleDevtoolsProps) {
  const [dark, setDark] = useState(defaultTheme === "dark");
  const [selected, setSelected] = useState<ExecutionTrace>();
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState(false);
  const [debugging, setDebugging] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const labelId = useId();
  const coverage = useMemo(() => coverageMap(rule, traces), [rule, traces]);
  const times = useMemo(() => traces.map((t) => layout(t).elapsed), [traces]);
  const history = traces
    .map((trace, i) => ({ trace, i }))
    .filter(
      ({ trace }) =>
        filter === "All" || trace.result.isPassed === (filter === "Passed"),
    )
    .reverse();
  const index = (
    (selected && history.find((item) => item.trace === selected)) ||
    history[0]
  )?.i;
  useEffect(() => {
    if (!expanded) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !dialogRef.current?.open) setExpanded(false);
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [expanded]);
  return (
    <section
      className={`rd-shell${dark ? " rd-dark" : ""}${expanded ? " rd-expanded" : ""}`}
      aria-label="Rule developer tools"
    >
      <header className="rd-header">
        <div className="rd-brand">
          <span className="rd-logo">
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m3 9 11-6 11 6-11 6z" fill="#ffffff38" />
              <path d="m3 14 11 6 11-6M3 19l11 6 11-6" />
            </svg>
          </span>
          Rule Devtools
        </div>
        {title && (
          <div className="rd-name">
            <Workflow />
            {title}
          </div>
        )}
        <div className="rd-actions">
          <button
            type="button"
            className="rd-icon"
            title={dark ? "Light mode" : "Dark mode"}
            aria-label={dark ? "Light mode" : "Dark mode"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            type="button"
            className="rd-icon"
            aria-label={expanded ? "Exit expanded view" : "Expand view"}
            title={expanded ? "Exit expanded view" : "Expand view"}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Minimize /> : <Expand />}
          </button>
          <button
            type="button"
            className="rd-primary"
            onClick={() => {
              setDebugging(true);
              dialogRef.current?.showModal();
            }}
          >
            <BugPlay />
            Live debugger
          </button>
        </div>
      </header>
      <div className="rd-body">
        <Overview traces={traces} times={times} coverage={coverage} />
        <div className="rd-workspace">
          <div className="rd-history">
            <div className="rd-heading">
              <History />
              <h3>History</h3>
              <span className="rd-count">
                {filter === "All"
                  ? history.length
                  : `${filter} · ${history.length}`}
              </span>
              <label
                className={`rd-filter rd-icon${filter !== "All" ? " active" : ""}`}
                title={`Filter traces · ${filter}`}
              >
                <Filter />
                <select
                  className="re-pick"
                  autoComplete="off"
                  aria-label="Filter traces"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setSelected(undefined);
                  }}
                >
                  {["All", "Passed", "Failed"].map((v) => (
                    <option
                      key={v}
                      data-mark={
                        v === "Passed" ? "✓" : v === "Failed" ? "×" : "∗"
                      }
                    >
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rd-list">
              {history.map(({ trace, i }) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={i === index}
                  onClick={() =>
                    setSelected(i === traces.length - 1 ? undefined : trace)
                  }
                >
                  <span
                    className={trace.result.isPassed ? "rd-good" : "rd-bad"}
                  >
                    {trace.result.isPassed ? (
                      <Check aria-label="Passed" />
                    ) : (
                      <X aria-label="Failed" />
                    )}
                  </span>
                  {traceName(i)}
                  <small>{milliseconds(times[i])} ms</small>
                </button>
              ))}
            </div>
          </div>
          {!traces.length ? (
            <div className="rd-unrecorded">
              <div className="rd-heading">
                <Waypoints />
                <h3>No executions yet</h3>
                <span>Start the live debugger to inspect your input.</span>
              </div>
              <RuleVisualizer
                key={String(dark)}
                theme={dark ? "dark" : "light"}
                rule={rule}
                title="Decision graph"
                highlights={coverage}
              />
            </div>
          ) : index === undefined ? (
            <div className="rd-empty">
              <Waypoints size={40} />
              <h3>No matching traces</h3>
              <button
                type="button"
                className="rd-primary"
                onClick={() => setFilter("All")}
              >
                Show all traces
              </button>
            </div>
          ) : (
            <Workspace
              key={index}
              index={index}
              rule={rule}
              traces={traces}
              dark={dark}
            />
          )}
        </div>
      </div>
      <dialog
        onClose={() => setDebugging(false)}
        className="rd-dialog"
        ref={dialogRef}
        aria-labelledby={labelId}
      >
        <div className="rd-heading">
          <BugPlay />
          <h3 id={labelId}>Live debugger</h3>
          <button
            type="button"
            className="rd-icon"
            title="Close debugger"
            aria-label="Close debugger"
            onClick={() => dialogRef.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>Run the current input. Separate breakpoint paths with commas.</p>
        {debugging && <RuleDebugger rule={rule} input={input} />}
      </dialog>
    </section>
  );
}
