import type { StudioProps } from "./ui";
import { milliseconds, display } from "../model";
import { useState, useRef } from "react";
export function moveSlide(n: number, key: string, max: number) {
  return Math.max(
    0,
    Math.min(
      max,
      n + (key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0),
    ),
  );
}
export default function Present({ run }: StudioProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const steps = run?.trace.steps ?? [];
  const s = steps[index] ?? steps[0];
  if (!s) return <p>Select a recorded trace.</p>;
  function move(k: string) {
    setIndex((i) => moveSlide(i, k, steps.length - 1));
  }
  return (
    <>
      <button
        className="primary"
        onClick={() => {
          setIndex(0);
          ref.current?.showModal();
        }}
      >
        Start presentation
      </button>
      <dialog
        ref={ref}
        aria-label="Decision presentation"
        style={{
          width: "94vw",
          maxWidth: "94vw",
          height: "90vh",
          margin: "auto",
          background: "var(--bg)",
          color: "var(--ink)",
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          move(e.key);
        }}
      >
        <div
          className="scene"
          style={{ textAlign: "center", padding: "7vh 6vw" }}
        >
          <small>
            {run?.name} · {steps.indexOf(s) + 1}/{steps.length}
          </small>
          <h1
            style={{
              fontSize: "clamp(28px,6vw,92px)",
              overflowWrap: "anywhere",
            }}
          >
            {display(s)}
          </h1>
          <p style={{ fontSize: 24 }}>
            {s.operator} · {milliseconds(s.durationMs)} ms
          </p>
          <strong
            style={{ fontSize: 42 }}
            className={s.isPassed ? "ok" : "warn"}
          >
            {s.isPassed ? "Matched" : "Missed"}
          </strong>
          <div
            className="barline"
            style={{
              marginBlock: 24,
              width: `${(100 * (steps.indexOf(s) + 1)) / steps.length}%`,
            }}
          />
          <div className="tools">
            <button onClick={() => move("ArrowLeft")}>Previous</button>
            <button onClick={() => move("ArrowRight")}>Next</button>
            <button onClick={() => ref.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
