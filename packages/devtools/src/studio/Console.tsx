import { useState } from "react";
import { explain } from "@usex/rule-engine";
import type { Snapshot } from "../runtime";
import { json } from "../model";
import type { StudioProps } from "./ui";
export function command(s: Snapshot, text: string) {
  const m = text
    .trim()
    .match(/^rules\.(list|inspect|profile|compare|explain)\((.*)\)$/);
  if (!m) throw new Error("Unknown command");
  const args: unknown[] = JSON.parse(`[${m[2]}]`);
  if (
    !args.every((x) => typeof x === "string") ||
    args.length !== (m[1] === "list" ? 0 : m[1] === "compare" ? 2 : 1)
  )
    throw new Error("Check arguments");
  if (m[1] === "list")
    return s.policies.map(({ id, name, revision }) => ({ id, name, revision }));
  if (m[1] === "compare")
    return args.map((revision) => {
      const row = [...s.runs].reverse().find((r) => r.revision === revision);
      if (!row) throw new Error("Unknown revision");
      return {
        revision,
        rule: row.rule,
        result: row.trace.result,
        duration: row.duration,
      };
    });
  const p = s.policies.find((p) => p.id === args[0]);
  if (!p) throw new Error("Unknown rule");
  if (m[1] === "inspect") return p;
  const rows = s.runs.filter((r) => r.id === p.id);
  if (!rows.length) throw new Error("No executions");
  if (m[1] === "explain") return explain(rows.at(-1)!.trace);
  return {
    calls: rows.length,
    errors: rows.filter((r) => r.error).length,
    averageMs: rows.reduce((n, r) => n + r.duration, 0) / rows.length,
  };
}
export default function Console({ state }: StudioProps) {
  const [text, setText] = useState("rules.");
  const [past, setPast] = useState<string[]>([]);
  const [i, setI] = useState(0);
  const [output, setOutput] = useState("");
  const suggestions = [
    "rules.list()",
    ...state.policies.flatMap((p) =>
      ["inspect", "profile", "explain"].map(
        (cmd) => `rules.${cmd}(${JSON.stringify(p.id)})`,
      ),
    ),
    'rules.compare("v1","v2")',
  ]
    .filter((x) => x.startsWith(text))
    .slice(0, 8);
  return (
    <>
      <form
        className="tools"
        onSubmit={(e) => {
          e.preventDefault();
          setPast([text, ...past].slice(0, 30));
          setI(0);
          try {
            setOutput(json(command(state, text)));
          } catch (error) {
            setOutput(String(error));
          }
        }}
      >
        <input
          aria-label="Command"
          style={{ flex: 1, fontFamily: "monospace" }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Tab" &&
              suggestions.length &&
              suggestions[0] !== text &&
              !e.shiftKey
            ) {
              e.preventDefault();
              setText(suggestions[0]);
            }
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              const n = Math.min(
                past.length,
                Math.max(0, i + (e.key === "ArrowUp" ? 1 : -1)),
              );
              setI(n);
              setText(past[n - 1] ?? "");
            }
          }}
        />
        <button className="primary">Run ↵</button>
      </form>
      <div className="tools">
        {suggestions.map((x) => (
          <button key={x} onClick={() => setText(x)}>
            {x}
          </button>
        ))}
      </div>
      <pre role="status">
        {output || "Read-only · Tab to complete · ↑ ↓ history"}
      </pre>
    </>
  );
}
