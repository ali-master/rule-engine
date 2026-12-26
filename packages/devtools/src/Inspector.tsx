import { useState } from "react";
import {
  ScanSearch,
  Copy,
  CircleX,
  CircleCheck,
  Check,
  Braces,
} from "lucide-react";
import { explain } from "@usex/rule-engine";
import type { TraceStep, RuleType, ExecutionTrace } from "@usex/rule-engine";
import { milliseconds, json, display } from "./model";

export function Outcome({ passed }: { passed: boolean }) {
  return (
    <span className={`rd-outcome ${passed ? "yes" : "no"}`}>
      {passed ? <CircleCheck /> : <CircleX />}
      {passed ? "Passed" : "Failed"}
    </span>
  );
}
function Code({ value }: { value: string }) {
  const [notice, setNotice] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied");
    } catch {
      setNotice("Copy unavailable");
    }
  }
  return (
    <div className="rd-code">
      <div>
        <Braces size={15} /> JSON <span role="status">{notice}</span>
        <button
          type="button"
          className="rd-icon"
          title="Copy JSON"
          aria-label="Copy JSON"
          onClick={copy}
        >
          {notice === "Copied" ? <Check /> : <Copy />}
        </button>
      </div>
      <pre tabIndex={0}>
        {value.split("\n").map((line, i) => (
          <span className="rd-line" key={i}>
            <i aria-hidden="true">{i + 1}</i>
            <span>
              {line
                .split(/("(?:[^"\\]|\\.)*"|true|false|null|-?\d+(?:\.\d+)?)/g)
                .map((token, j) =>
                  j % 2 ? (
                    <b
                      key={j}
                      className={
                        token.startsWith('"')
                          ? line.includes(`${token}:`)
                            ? "key"
                            : "str"
                          : "num"
                      }
                    >
                      {token}
                    </b>
                  ) : (
                    token
                  ),
                )}
            </span>
          </span>
        ))}
      </pre>
    </div>
  );
}
export function Inspector({
  step,
  trace,
  rule,
}: {
  step?: TraceStep;
  trace: ExecutionTrace;
  rule: RuleType;
}) {
  const [tab, setTab] = useState("Step");
  const code = json(
    tab === "Rule" ? rule : tab === "Decision" ? trace.result : step,
  );
  return (
    <aside className="rd-inspector" aria-label="Inspector">
      <div className="rd-heading">
        <ScanSearch />
        <h3>Inspector</h3>
      </div>
      <div className="rd-tabs">
        {["Step", "Decision", "Rule"].map((t) => (
          <button
            type="button"
            key={t}
            aria-pressed={t === tab}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="rd-detail" key={tab}>
        {tab === "Step" &&
          (step ? (
            <>
              <div className="rd-detail-title">
                <strong>{display(step)}</strong>
                <Outcome passed={step.isPassed} />
              </div>
              <dl>
                {step.operator && (
                  <>
                    <dt>Operator</dt>
                    <dd>{step.operator}</dd>
                  </>
                )}
                {"actual" in step && (
                  <>
                    <dt>Actual</dt>
                    <dd className="rd-actual">{json(step.actual)}</dd>
                  </>
                )}
                {"expected" in step && (
                  <>
                    <dt>Expected</dt>
                    <dd>{json(step.expected)}</dd>
                  </>
                )}
                <dt>Duration</dt>
                <dd>{milliseconds(step.durationMs)} ms</dd>
                {step.reused && (
                  <>
                    <dt>Source</dt>
                    <dd>Reused</dd>
                  </>
                )}
                <dt>Path</dt>
                <dd>{step.path}</dd>
              </dl>
            </>
          ) : (
            <p>No steps recorded</p>
          ))}
        {tab === "Decision" && (
          <>
            <div className="rd-detail-title">
              <strong>Decision</strong>
              <Outcome passed={trace.result.isPassed} />
            </div>
            <pre className="rd-explain">{explain(trace)}</pre>
          </>
        )}
        {(tab !== "Step" || step) && <Code key={code} value={code} />}
      </div>
    </aside>
  );
}
