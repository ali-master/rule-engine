import { saveSnapshot } from "./snapshots";
import type { Frame } from "./snapshots";
import type { Run, Recorder } from "./runtime";
import { Ribbon } from "./Signals";
import { useState, useEffect, Suspense, lazy } from "react";
import { SkipForward, SkipBack, Play, Pause, GitFork } from "lucide-react";
import type { TraceStep } from "@usex/rule-engine";
import { Code } from "./Explorer";
import { milliseconds, display } from "./model";
const Graph = lazy(() => import("./Graph"));
export function stopAt(
  step: TraceStep | undefined,
  path: string,
  when: string,
) {
  return (
    !!step &&
    step.path === path &&
    (when === "always" || step.isPassed === (when === "match"))
  );
}
export function Replay({
  run,
  threshold,
  initial,
  recorder,
}: {
  initial?: Frame;
  recorder?: Recorder;
  run: Run;
  threshold: number;
}) {
  const { steps } = run.trace;
  const [index, setIndex] = useState(initial?.index ?? 0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(initial?.speed ?? 1);
  const [point, setPoint] = useState(initial?.point ?? "");
  const [when, setWhen] = useState(initial?.when ?? "always");
  const [graph, setGraph] = useState(initial?.graph ?? false);
  const last = steps.length - 1;
  const step = steps[index];
  useEffect(() => {
    if (!playing || index >= last) return;
    const timer = setTimeout(() => {
      const n = index + 1;
      setIndex(n);
      if (n === last || stopAt(steps[n], point, when)) setPlaying(false);
    }, 700 / speed);
    return () => clearTimeout(timer);
  }, [playing, steps, index, last, point, when, speed]);
  if (!step)
    return (
      <p>
        {run.cache === "hit"
          ? "Cache hit · no checks executed"
          : "No recorded steps for this call"}
      </p>
    );
  function move(i: number) {
    setIndex(i);
    setPlaying(false);
  }
  return (
    <>
      <h2>
        {run.name}{" "}
        <small>
          Recorded decision · {index + 1} / {steps.length}
        </small>
      </h2>
      <div className="tools">
        {recorder && (
          <button
            onClick={() =>
              saveSnapshot(recorder, { run, index, speed, point, when, graph })
            }
          >
            Save snapshot
          </button>
        )}
        <button
          disabled={!index}
          title="Previous step"
          onClick={() => move(index - 1)}
        >
          <SkipBack />
        </button>
        <button
          title="Play or pause"
          disabled={!last}
          onClick={() => {
            if (index === last) setIndex(0);
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          title="Next step"
          disabled={index === last}
          onClick={() => move(index + 1)}
        >
          <SkipForward />
        </button>
        <input
          type="range"
          min={0}
          max={last}
          aria-label="Frame"
          value={index}
          onChange={(e) => move(Number(e.target.value))}
        />
        <button onClick={() => setSpeed(speed === 4 ? 0.5 : speed * 2)}>
          {speed}×
        </button>
        <button
          onClick={() => setPoint(step.path === point ? "" : step.path)}
          aria-pressed={point === step.path}
        >
          ● Breakpoint
        </button>
        <button
          title="Breakpoint condition"
          onClick={() =>
            setWhen(
              when === "always"
                ? "match"
                : when === "match"
                  ? "fail"
                  : "always",
            )
          }
        >
          {when}
        </button>
        <button aria-pressed={graph} onClick={() => setGraph(!graph)}>
          <GitFork />
          Visualizer
        </button>
      </div>
      <Ribbon steps={steps} index={index} move={move} />
      {graph ? (
        <Suspense fallback="Loading graph…">
          <Graph run={run} index={index} threshold={threshold} move={move} />
        </Suspense>
      ) : (
        <div className="checks">
          {steps.map((s, i) => (
            <button
              className="row"
              key={s.path}
              style={{
                paddingInlineStart:
                  8 + Math.min(12, s.path.split(".").length) * 12,
              }}
              aria-pressed={i === index}
              onClick={() => move(i)}
            >
              <span
                className={
                  point === s.path
                    ? "bad"
                    : i > index
                      ? ""
                      : s.isPassed
                        ? "ok"
                        : "warn"
                }
              >
                {point === s.path
                  ? "● "
                  : i > index
                    ? "○ "
                    : s.isPassed
                      ? "✓ "
                      : "× "}
                {display(s)}
              </span>
              {s.operator}
              <code>{milliseconds(s.durationMs)} ms</code>
            </button>
          ))}
        </div>
      )}
      <Code value={step} title={step.path} />
    </>
  );
}
