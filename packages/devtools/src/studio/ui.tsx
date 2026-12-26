import { Code } from "../Explorer";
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
  const [answer, setAnswer] = useState<unknown>();
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          setAnswer(undefined);
          try {
            const data = await run();
            setAnswer(data ?? "Completed");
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
      {answer !== undefined && <Results value={answer} />}
    </>
  );
}
export function Results({ value }: { value: unknown }) {
  if (!value || typeof value !== "object")
    return <pre role="status">{String(value)}</pre>;
  const rows = Array.isArray(value) ? value : [value];
  return (
    <section className="job-output" aria-label="Results">
      <p role="status">
        {rows.length === 0
          ? "No results"
          : rows.length === 1
            ? "1 result"
            : `${rows.length} results`}
        {rows.length > 25 ? " · first 25 shown" : ""}
      </p>
      {rows.slice(0, 25).map((row, i) => {
        if (row === null || typeof row !== "object")
          return <pre key={i}>{json(row)}</pre>;
        const entries = Object.entries(row);
        const metrics = entries.filter(
          ([, v]) =>
            typeof v === "number" ||
            typeof v === "boolean" ||
            (typeof v === "string" && v.length <= 80),
        );
        const title =
          typeof row.id === "string"
            ? row.id
            : typeof row.name === "string"
              ? row.name
              : null;
        return (
          <div key={i} className="result-card">
            {title && <strong>{title}</strong>}
            <dl>
              {metrics
                .filter(([k, v]) => !(k === "id" && title === v))
                .slice(0, 10)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k.replace(/([a-z])([A-Z])/g, "$1 $2")}</dt>
                    <dd className={k === "passed" ? (v ? "ok" : "bad") : ""}>
                      {typeof v === "number" ? Number(v.toFixed(3)) : String(v)}
                    </dd>
                  </div>
                ))}
            </dl>
            {Array.isArray(row.failures) && row.failures.length > 0 && (
              <p className="warn">{row.failures.map(String).join(" · ")}</p>
            )}
            {entries.length > metrics.length || metrics.length > 10 ? (
              <Code title="Details" value={row} />
            ) : null}
          </div>
        );
      })}
      <Code title="Full result JSON" value={value} />
    </section>
  );
}
