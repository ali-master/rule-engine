import type { StudioProps } from "./ui";
import { useState } from "react";
import { Job } from "./ui";
export default function Retention({ recorder, state }: StudioProps) {
  const [minutes, setMinutes] = useState(recorder.retention().age / 60000);
  const [count, setCount] = useState(recorder.retention().count);
  return (
    <>
      <p>
        {state.runs.length} captured · applying limits permanently removes older
        runs
      </p>
      <div className="tools">
        <label>
          Minutes
          <input
            type="number"
            min={0}
            value={minutes}
            onChange={(e) => setMinutes(+e.target.value)}
          />
        </label>
        <label>
          Keep
          <input
            type="number"
            min={1}
            max={recorder.limit}
            value={count}
            onChange={(e) => setCount(+e.target.value)}
          />
        </label>
        <Job
          label="Apply and prune"
          run={() => recorder.setRetention(minutes * 60000, count)}
        />
        <details>
          <summary>Purge sessions</summary>
          <button onClick={() => recorder.clear()}>
            Delete recorded runs and notes
          </button>
        </details>
      </div>
    </>
  );
}
