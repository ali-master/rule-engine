import { useState, useEffect } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  ExecutionTrace,
  CriteriaObject,
} from "@usex/rule-engine";
import { RuleVisualizer } from "./RuleVisualizer";
import type { RuleVisualizerProps } from "./RuleVisualizer";

export async function simulateInput(rule: RuleType, text: string) {
  const input = JSON.parse(text);
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new TypeError("Enter one JSON object");
  return RuleEngine.getInstance().trace(rule, input);
}

export function WhatIf({
  initialInput,
  ...props
}: Omit<RuleVisualizerProps, "trace"> & { initialInput: CriteriaObject }) {
  const initial = JSON.stringify(initialInput, null, 2);
  const [text, setText] = useState(initial);
  const [run, setRun] = useState<{
    rule: RuleType;
    text: string;
    trace?: ExecutionTrace;
    error?: string;
  }>();
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      simulateInput(props.rule, text).then(
        (trace) => {
          if (current) setRun({ rule: props.rule, text, trace });
        },
        (error) => {
          if (current)
            setRun({
              rule: props.rule,
              text,
              error:
                error instanceof Error
                  ? error.message
                  : "Invalid rule or input",
            });
        },
      );
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [props.rule, text]);
  const active =
    run?.rule === props.rule && run.text === text ? run : undefined;
  return (
    <section aria-label="What-if simulation">
      <label>
        Input JSON
        <textarea
          style={{ display: "block", width: "100%", fontFamily: "monospace" }}
          rows={8}
          spellCheck={false}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <button type="button" onClick={() => setText(initial)}>
        Reset input
      </button>
      {active?.error ? (
        <p role="alert">{active.error}</p>
      ) : (
        <output>
          {active?.trace ? JSON.stringify(active.trace.result) : "Evaluating…"}
        </output>
      )}
      <RuleVisualizer {...props} trace={active?.trace} />
    </section>
  );
}
