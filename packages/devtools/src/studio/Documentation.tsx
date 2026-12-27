import type { StudioProps } from "./ui";
import type { Run, Policy } from "../runtime";
import { Code } from "../Explorer";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
import { download } from "./Share";
export function documentation(
  p: Policy,
  rows: readonly Run[],
  audience: string,
) {
  const examples = rows
    .filter((r) => r.id === p.id && r.revision === p.revision)
    .slice(-5)
    .map((r) => ({
      paths: r.trace.steps.map((s) => s.path),
      matched: r.trace.result.isPassed,
      error: !!r.error,
    }));
  return {
    action: "Ask" as const,
    rule: p.rule,
    question: `Write a Markdown guide for ${
      audience
    } with purpose, boundary examples and limitations. Use these observed outcomes: ${json(
      examples,
    )}`,
  };
}
export default function Documentation({ policy, state, options }: StudioProps) {
  const [audience, setAudience] = useState("QA");
  const [text, setText] = useState("");
  if (!policy || !options.assistant) return <p>Select a rule</p>;
  const req = documentation(policy, state.runs, audience);
  return (
    <>
      <div className="tools">
        {["Engineering", "QA", "Product"].map((a) => (
          <button
            key={a}
            aria-pressed={a === audience}
            onClick={() => {
              setAudience(a);
              setText("");
            }}
          >
            {a}
          </button>
        ))}
      </div>
      <Code title="Review request" value={req} />
      <Job
        key={audience}
        label="Generate guide"
        run={async () => {
          const answer = await options.assistant!(req);
          setText(
            typeof answer === "string"
              ? answer
              : answer && typeof answer === "object" && "answer" in answer
                ? String(answer.answer)
                : json(answer),
          );
          return "Draft ready";
        }}
      />
      {text && (
        <>
          <textarea
            aria-label="Markdown guide"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button onClick={() => download(text, "decision.md")}>
            Save Markdown
          </button>
        </>
      )}
    </>
  );
}
