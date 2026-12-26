import { useState } from "react";
import type { ViewProps } from "../plugins";
import type { DevtoolsConfig } from "../mount";
import { json } from "../model";
export interface StudioProps extends ViewProps {
  preview: (style?: DevtoolsConfig["appearance"]) => void;
  options: DevtoolsConfig;
  inspect: (key: string) => void;
  select: (id: string) => void;
}
export function Job({
  label,
  run,
}: {
  label: string;
  run: () => Promise<unknown> | unknown;
}) {
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          setAnswer("");
          try {
            const data = await run();
            setAnswer(typeof data === "string" ? data : json(data));
          } catch (e) {
            setError(String(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Working…" : label}
      </button>
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      {answer && <pre role="status">{answer}</pre>}
    </>
  );
}
