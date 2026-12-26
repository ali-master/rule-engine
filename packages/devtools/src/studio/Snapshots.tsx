import { useState } from "react";
import { Replay } from "../Replay";
import { Code } from "../Explorer";
import type { StudioProps } from "./ui";
import { snapshots } from "../snapshots";
export default function Snapshots({ recorder }: StudioProps) {
  const [rows, setRows] = useState(() => snapshots.get(recorder) ?? []);
  const [active, setActive] = useState(0);
  const item = rows[active];
  return (
    <>
      <div className="tools">
        {rows.map((r, i) => (
          <button
            key={i}
            aria-pressed={i === active}
            onClick={() => setActive(i)}
          >
            #{r.run.key} · Step {r.index + 1}
          </button>
        ))}
        <button
          onClick={() => {
            snapshots.delete(recorder);
            setRows([]);
            setActive(0);
          }}
        >
          Delete snapshots
        </button>
      </div>
      {item ? (
        <>
          <Replay key={active} run={item.run} initial={item} threshold={10} />
          <Code value={item.run} title="Snapshot data" />
        </>
      ) : (
        <p>Save a debugger step to restore it here.</p>
      )}
    </>
  );
}
