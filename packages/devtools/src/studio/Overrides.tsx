import { useState } from "react";
import type { StudioProps } from "./ui";
export default function Overrides({ policy, options, recorder }: StudioProps) {
  const [status, setStatus] = useState("");
  if (!options.allowOverrides || !policy)
    return (
      <p>
        Enable allowOverrides in a development-only client and select a policy.
      </p>
    );
  return (
    <>
      <p>
        Changes the running application's boolean result. Original checks still
        execute.
      </p>
      <div className="tools">
        {[true, false, undefined].map((value) => (
          <button
            key={String(value)}
            onClick={() => {
              recorder.override(policy.id, value);
              setStatus(value === undefined ? "Restored" : String(value));
            }}
          >
            {value === undefined ? "Restore" : `Force ${value}`}
          </button>
        ))}
        {status}
      </div>
    </>
  );
}
