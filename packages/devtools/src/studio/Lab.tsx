import { useState } from "react";
import type { z } from "zod";
import { Job } from "./ui";
import { json } from "../model";
export function Lab<T>({
  label,
  initial,
  schema,
  execute,
}: {
  label: string;
  initial: unknown;
  schema: z.ZodType<T>;
  execute: (v: T) => unknown;
}) {
  const [raw, setRaw] = useState(() => json(initial));
  return (
    <>
      <label>
        Experiment settings
        <textarea
          spellCheck={false}
          style={{ minHeight: 142 }}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />
      </label>
      <div className="tools">
        <button onClick={() => setRaw(json(initial))}>Reset</button>
        <Job
          key={raw}
          label={label}
          run={() => execute(schema.parse(JSON.parse(raw)))}
        />
      </div>
    </>
  );
}
