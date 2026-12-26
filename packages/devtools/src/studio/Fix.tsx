import { useState } from "react";
import { alternative } from "./Why";
import type { StudioProps } from "./ui";
import { simulate, changes } from "../Playground";
import { json } from "../model";
import { Job } from "./ui";
export async function fix(
  rule: Parameters<typeof alternative>[0],
  raw: string,
) {
  return json((await alternative(rule, JSON.parse(raw))).candidate);
}
export default function Fix({ run }: StudioProps) {
  const original = json(run?.resolved ?? run?.input ?? {});
  const [draft, setDraft] = useState(original);
  const [error, setError] = useState("");
  if (!run) return <p>Select a fallback execution</p>;
  return (
    <>
      <textarea
        aria-label="Draft input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="tools">
        <button
          className="primary"
          onClick={async () => {
            try {
              const next = await fix(run.rule, draft);
              setDraft(next);
              setError(
                changes(JSON.parse(original), JSON.parse(next)).join("\n"),
              );
            } catch (e) {
              setError(String(e));
            }
          }}
        >
          Fix draft
        </button>
        <button
          onClick={() => {
            setDraft(original);
            setError("");
          }}
        >
          Reset
        </button>
        <Job label="Run draft" run={() => simulate(json(run.rule), draft)} />
      </div>
      <pre role="status">{error}</pre>
    </>
  );
}
