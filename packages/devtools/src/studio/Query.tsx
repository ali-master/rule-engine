import { useState } from "react";
import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
export function query(rows: readonly Run[], raw: string) {
  let rest = raw.trim();
  const tokens = [];
  let result = rows;
  while (rest) {
    const m =
      /^(duration|environment|group|id|name|cache|field|operator|status|has)\s*([:=]|!=|>=|<=|[<>])\s*(?:"([^"]+)"|([^\s"]+))(?=\s|$)/i.exec(
        rest,
      );
    if (!m) throw new Error(`Invalid filter: ${rest}`);
    const [, key, op, q, v] = m;
    const k = key.toLowerCase();
    const value = (q ?? v).toLowerCase();
    tokens.push({ key, op, value });
    rest = rest
      .slice(m[0].length)
      .trim()
      .replace(/^and\s+/i, "");
    if (k === "duration") {
      if (!/^\d+(?:\.\d+)?(?:ms)?$/.test(value))
        throw new Error("Expected milliseconds");
      const n = Number.parseFloat(value);
      result = result.filter(({ duration: d }) =>
        op === ">"
          ? d > n
          : op === "<"
            ? d < n
            : op === ">="
              ? d >= n
              : op === "<="
                ? d <= n
                : op === "!="
                  ? d !== n
                  : d === n,
      );
    } else {
      if (![":", "=", "!="].includes(op)) throw new Error("Expected : = or !=");
      if (k === "has" && value !== "error") throw new Error("Use has:error");
      result = result.filter((r) => {
        const vals =
          k === "operator" || k === "field"
            ? r.trace.steps.map((s) => s[k])
            : [
                k === "status"
                  ? r.error
                    ? "error"
                    : r.trace.result.isPassed
                      ? "passed"
                      : "failed"
                  : k === "has"
                    ? r.error
                      ? "error"
                      : ""
                    : r[k as "name" | "environment" | "id" | "group" | "cache"],
              ];
        return (
          vals.some((x) =>
            op === ":"
              ? x?.toLowerCase().includes(value)
              : x?.toLowerCase() === value,
          ) !==
          (op === "!=")
        );
      });
    }
  }
  return { tokens, result };
}
export default function Query({ state, inspect }: StudioProps) {
  const [raw, setRaw] = useState("duration >= 0ms");
  let view;
  try {
    const { tokens, result } = query(state.runs, raw);
    view = (
      <>
        <div className="tools">
          {tokens.map(({ key, op, value }, i) => (
            <code key={i}>
              {key} <b className="ok">{op}</b> {value}
            </code>
          ))}
          <small>{result.length} matches</small>
        </div>
        {result
          .slice(-200)
          .reverse()
          .map((r) => (
            <button className="row" key={r.key} onClick={() => inspect(r.key)}>
              #{r.key} · {r.name} · {r.duration.toFixed(2)} ms · {r.environment}
            </button>
          ))}
      </>
    );
  } catch (e) {
    view = <p role="alert">{String(e)}</p>;
  }
  return (
    <>
      <input
        aria-label="Decision filters"
        style={{ width: "100%" }}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <p>Try field:total AND status=failed · cache:miss · has:error</p>
      {view}
    </>
  );
}
