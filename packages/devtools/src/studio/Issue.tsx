import { useState } from "react";
import type { Run } from "../runtime";
import { share, download } from "./Share";
import type { StudioProps } from "./ui";
export function issue(r: Run) {
  const plain = (s: string) =>
    s.replace(/[^\p{L}\p{N} ._-]/gu, " ").slice(0, 120);
  return [
    `## Unexpected decision · ${plain(r.name)}`,
    `Environment: ${plain(r.environment)} / ${r.mode}`,
    "### Steps to reproduce",
    "1. Import the reviewed recording in Sessions.",
    "2. Open the decision in Rules, then replay the same input in Playground.",
    "3. Compare the first differing condition.",
    "### Expected",
    "Describe the expected branch and output.",
    "### Observed",
    `${r.error ? "Error" : r.trace.result.isPassed ? "Passed" : "Failed"} in ${
      r.duration
    } ms`,
    "~~~json",
    share([r]),
    "~~~",
    "- [ ] Attach a redacted recording if safe.",
  ].join("\n");
}
export default function Issue({ run }: StudioProps) {
  return run ? (
    <Draft key={run.key} row={run} />
  ) : (
    <p>Select a decision first.</p>
  );
}
function Draft({ row }: { row: Run }) {
  const [text, setText] = useState(() => issue(row));
  return (
    <>
      <textarea
        aria-label="Issue Markdown"
        style={{ minHeight: 240 }}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button className="primary" onClick={() => download(text, "issue.md")}>
        Save Markdown draft
      </button>
    </>
  );
}
