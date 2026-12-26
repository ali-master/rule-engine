import { RuleVisualizer, createRuleGraph } from "@usex/rule-engine-visualizer";
import type { Highlights } from "@usex/rule-engine-visualizer";
import { RuleEngine } from "@usex/rule-engine";
import type { Run } from "./runtime";
import css from "@usex/rule-engine-visualizer/styles?inline";
export default function Graph({
  run,
  index,
  threshold,
  move,
}: {
  run: Run;
  index: number;
  threshold: number;
  move: (index: number) => void;
}) {
  if (!RuleEngine.validate(run.rule).isValid)
    return <p>Correct rule validation errors before exploring the graph.</p>;
  const highlights: Highlights = new Map();
  for (const node of createRuleGraph(run.rule).nodes) {
    if (["condition", "constraint"].includes(node.data.kind))
      highlights.set(node.id, { label: "Skipped", tone: "neutral" });
  }
  run.trace.steps.forEach((s, i) =>
    highlights.set(s.path, {
      label:
        i === index
          ? "◆ Current"
          : i > index
            ? "Pending"
            : s.durationMs >= threshold
              ? "Slow"
              : s.isPassed
                ? "Passed"
                : "Failed",
      tone:
        i > index
          ? "neutral"
          : s.durationMs >= threshold
            ? "warm"
            : s.isPassed
              ? "cool"
              : "hot",
    }),
  );
  return (
    <div className="graph">
      <style>{css}</style>
      <RuleVisualizer
        theme="dark"
        title={run.name}
        rule={run.rule}
        highlights={highlights}
        onNodeSelect={(path) => {
          const frame = run.trace.steps.findIndex((s) => s.path === path);
          if (frame >= 0) move(frame);
        }}
      />
    </div>
  );
}
