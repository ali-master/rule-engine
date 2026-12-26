import { useState, createElement as h } from "react";
import {
  TraceReplay,
  RuleVisualizer,
  RuleDebugger,
  heatmap,
  executionStats,
  coverageMap,
} from "@usex/rule-engine-visualizer";
import { explain } from "@usex/rule-engine";
import type {
  RuleType,
  ExecutionTrace,
  CriteriaObject,
} from "@usex/rule-engine";
export function RuleDevtools({
  rule,
  input,
  traces,
}: {
  rule: RuleType;
  input: CriteriaObject;
  traces: readonly ExecutionTrace[];
}) {
  const [mode, setMode] = useState("Timing");
  const latest = traces.at(-1);
  const highlights =
    mode === "Coverage"
      ? coverageMap(rule, traces)
      : mode === "Statistics"
        ? executionStats(traces)
        : latest
          ? heatmap(latest)
          : undefined;
  return h(
    "section",
    { "aria-label": "Rule developer tools" },
    h(
      "details",
      null,
      h("summary", null, "Live debugger"),
      h(RuleDebugger, { rule, input }),
    ),
    latest &&
      h(
        "details",
        null,
        h("summary", null, "Last decision"),
        h("pre", null, explain(latest)),
        h(TraceReplay, { trace: latest, key: traces.length }),
      ),
    h(
      "label",
      null,
      "Overlay",
      h(
        "select",
        {
          value: mode,
          onChange: (event: React.ChangeEvent<HTMLSelectElement>) =>
            setMode(event.target.value),
        },
        ["Timing", "Statistics", "Coverage"].map((label) =>
          h("option", { key: label }, label),
        ),
      ),
    ),
    h(RuleVisualizer, {
      rule,
      highlights,
      trace: mode === "Timing" ? latest : undefined,
    }),
  );
}
