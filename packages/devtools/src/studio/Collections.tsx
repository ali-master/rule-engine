import type { StudioProps } from "./ui";
import type { Recorder } from "../runtime";
import { useState } from "react";
type Groups = Map<string, string[]>;
const store = new WeakMap<Recorder, Groups>();
export function collect(groups: Groups, name: string, key: string) {
  const next = new Map(groups);
  const label = name.trim();
  if (label) next.set(label, [...new Set([...(next.get(label) ?? []), key])]);
  return next;
}
export default function Collections({
  state,
  run,
  recorder,
  inspect,
}: StudioProps) {
  const [name, setName] = useState("Regression");
  const [groups, setGroups] = useState<Groups>(
    () => store.get(recorder) ?? new Map(),
  );
  function update(next: Groups) {
    store.set(recorder, next);
    setGroups(next);
  }
  return (
    <>
      <div className="tools">
        <input
          aria-label="Collection"
          maxLength={70}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          disabled={!run || !name.trim()}
          onClick={() => run && update(collect(groups, name, run.key))}
        >
          Add decision
        </button>
      </div>
      {[...groups].map(([label, keys]) => (
        <div className="scene" key={label}>
          <small>
            {label} · {keys.length}
          </small>
          {keys.map((key) => (
            <div className="tools" key={key}>
              <button
                disabled={!state.runs.some((r) => r.key === key)}
                onClick={() => inspect(key)}
              >
                #{key}
              </button>
              <button
                onClick={() => {
                  const next = new Map(groups);
                  if (keys.length === 1) next.delete(label);
                  else
                    next.set(
                      label,
                      keys.filter((x) => x !== key),
                    );
                  update(next);
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
