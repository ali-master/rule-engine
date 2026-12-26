import { restore, presets } from "../workspace";
import type { Preset } from "../workspace";
import { useState, useEffect } from "react";
import { Monitor } from "../Monitor";
import { Profiler } from "../Profiler";
import { Replay } from "../Replay";
import { Details } from "../Explorer";
import { Playground } from "../Playground";
import { Insights } from "../Insights";
import type { StudioProps } from "./ui";
export const panes = [
  "Checks",
  "Replay",
  "Timeline",
  "Performance",
  "Draft",
  "Coverage",
] as const;
export type Pane = (typeof panes)[number];
export function exchange(list: Pane[], from: string, to: Pane) {
  const a = list.findIndex((k) => k === from);
  const b = list.indexOf(to);
  const next = list.slice();
  if (a >= 0 && b >= 0) [next[a], next[b]] = [next[b], next[a]];
  return next;
}
export default function Desk({
  state,
  policy,
  run,
  options,
  inspect,
}: StudioProps) {
  const remember = options.workspace?.rememberLayout;
  const [preset, setPreset] = useState<Preset>(
    options.workspace?.preset ?? "debugging",
  );
  const [initial] = useState(() => restore(preset, remember));
  const [list, setList] = useState(initial.list);
  const [split, setSplit] = useState(initial.split);
  useEffect(() => {
    if (remember)
      try {
        localStorage.setItem(
          `usex.desk.${preset}`,
          JSON.stringify({ list, split }),
        );
      } catch {
        /* optional */
      }
  }, [remember, preset, list, split]);
  function choose(name: Preset, reset = false) {
    const layout = restore(name, remember && !reset);
    setPreset(name);
    setList(layout.list);
    setSplit(layout.split);
  }
  const threshold = options.performance?.slowThreshold ?? 10;
  function panel(name: Pane) {
    if (!policy) return <p>Select a policy</p>;
    switch (name) {
      case "Checks":
        return <Details policy={policy} run={run} />;
      case "Replay":
        return run && <Replay key={run.key} run={run} threshold={threshold} />;
      case "Timeline":
        return (
          <Monitor
            runs={state.runs}
            inspect={inspect}
            timeline
            threshold={threshold}
          />
        );
      case "Performance":
        return <Profiler runs={state.runs} run={run} threshold={threshold} />;
      case "Draft":
        return <Playground policy={policy} run={run} runs={state.runs} />;
      case "Coverage":
        return <Insights policy={policy} run={run} state={state} />;
    }
  }
  return (
    <>
      <div className="tools">
        {(Object.keys(presets) as Preset[]).map((name) => (
          <button
            key={name}
            aria-pressed={preset === name}
            onClick={() => choose(name)}
          >
            {name}
          </button>
        ))}
        <button onClick={() => choose(preset, true)}>Restore</button>
      </div>
      <div className="tools">
        {panes.map((k) => (
          <button
            key={k}
            aria-pressed={list.includes(k)}
            onClick={() =>
              setList(
                list.includes(k) ? list.filter((v) => v !== k) : [...list, k],
              )
            }
          >
            {k}
          </button>
        ))}
        <input
          type="range"
          min={25}
          max={75}
          aria-label="Pane width"
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
        />
      </div>
      <div
        className="desk"
        style={{ gridTemplateColumns: `${split}fr ${100 - split}fr` }}
      >
        {list.map((name) => (
          <section
            key={name}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              setList(
                exchange(list, e.dataTransfer.getData("text/plain"), name),
              );
            }}
          >
            <button
              className="handle"
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", name)}
              onClick={() => setList(exchange(list, list[0], name))}
            >
              ⠿ {name}
            </button>
            {panel(name)}
          </section>
        ))}
      </div>
    </>
  );
}
