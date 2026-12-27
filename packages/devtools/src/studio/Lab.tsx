import { useState } from "react";
import type { z } from "zod";
import { Job } from "./ui";
import { json } from "../model";
const choices: Record<string, string[]> = {
  distribution: ["uniform", "triangular"],
  fault: ["timeout", "delay", "disconnect", "error"],
};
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
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    /* Preserve the partial JSON while editing. */
  }
  const valid = schema.safeParse(data);
  const fields =
    data && typeof data === "object" && !Array.isArray(data)
      ? Object.entries(data).filter(
          ([, v]) => typeof v === "number" || typeof v === "string",
        )
      : [];
  return (
    <>
      <div className="scene">
        <div className="orbit-head">
          <small>
            Sandbox ·{" "}
            {Array.isArray(data)
              ? `${data.length} cases`
              : `${Object.keys(data ?? {}).length} parameters`}
          </small>
          <span role="status">
            {valid.success
              ? "Ready"
              : data === undefined
                ? "Editing JSON"
                : valid.error.issues[0]?.message}
          </span>
        </div>
        {fields.length > 0 && (
          <div className="deck">
            {fields.map(([name, value]) => {
              const update = (v: unknown) =>
                setRaw(json({ ...(data as object), [name]: v }));
              const options = Object.hasOwn(choices, name)
                ? choices[name]
                : undefined;
              return (
                <div className="knob" key={name}>
                  <small>{name}</small>
                  {options ? (
                    <div className="tools">
                      {options.map((option) => (
                        <button
                          key={option}
                          aria-pressed={option === value}
                          onClick={() => update(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      aria-label={name}
                      type={typeof value === "number" ? "number" : "text"}
                      value={value}
                      onChange={(e) =>
                        update(
                          typeof value === "number"
                            ? +e.target.value
                            : e.target.value,
                        )
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
        <details open={!fields.length}>
          <summary>Experiment settings · JSON</summary>
          <textarea
            spellCheck={false}
            aria-label="Experiment settings"
            style={{ minHeight: 142 }}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
        </details>
      </div>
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
