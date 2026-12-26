import type { ExecutionTrace, RuleType } from "@usex/rule-engine";
import { RuleEngine } from "@usex/rule-engine";
import { RuleBuilder, useUnifiedRuleStore } from "@usex/rule-engine-builder";
import { RuleVisualizer } from "@usex/rule-engine-visualizer";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { fromHash, generateCode, parseDraft, pretty } from "./draft";
import "@usex/rule-engine-builder/styles";
import "@usex/rule-engine-visualizer/styles";
import "./style.css";
const initial = location.hash
  ? fromHash(location.hash)
  : {
      rule: pretty({
        conditions: {
          and: [{ field: "total", operator: "greater-than", value: 100 }],
          result: { value: "Free delivery" },
        },
        default: { value: "Standard delivery" },
      }),
      input: pretty({ total: 120 }),
    };
export function App() {
  const [rule, setRule] = useState(initial.rule);
  const [input, setInput] = useState(initial.input);
  const [builder, setBuilder] = useState(false);
  const [notice, setNotice] = useState("");
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<{
    rule: RuleType;
    trace: ExecutionTrace;
    elapsed: number;
    code: string;
  }>();
  async function act(action: "run" | "edit" | "share") {
    setNotice("");
    try {
      const draft = parseDraft(rule, input);
      if (action === "edit") {
        useUnifiedRuleStore.getState().resetRule(draft.rule);
        setBuilder(true);
      } else if (action === "share") {
        const url = new URL(location.href);
        url.hash = new URLSearchParams({ rule, input }).toString();
        await navigator.clipboard.writeText(url.href);
        setNotice("Link copied. It includes both JSON documents.");
      } else {
        setRunning(true);
        const start = performance.now();
        const trace = await RuleEngine.getInstance().trace(
          draft.rule,
          draft.input,
        );
        setRun({
          rule: draft.rule,
          trace,
          elapsed: performance.now() - start,
          code: generateCode(rule, input),
        });
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Evaluation failed");
    } finally {
      setRunning(false);
    }
  }
  return (
    <div className="lab">
      <header>
        <div>
          <small>RULE ENGINE / WORKSPACE</small>
          <h1>Decision playground</h1>
        </div>
        <div className="actions">
          <button disabled={running} onClick={() => act("edit")}>
            Visual builder
          </button>
          <button disabled={running} onClick={() => act("share")}>
            Copy link with data
          </button>
          <button className="run" disabled={running} onClick={() => act("run")}>
            {running ? "Running…" : "Run rule"}
          </button>
        </div>
      </header>
      {notice && <p role="status">{notice}</p>}
      {builder ? (
        <>
          <button
            className="run"
            onClick={() => {
              setRule(pretty(useUnifiedRuleStore.getState().rule));
              setRun(undefined);
              setBuilder(false);
            }}
          >
            Use edited rule
          </button>
          <button onClick={() => setBuilder(false)}>Cancel</button>
          <RuleBuilder />
        </>
      ) : (
        <>
          <div className="editors">
            <label>
              Rule JSON
              <textarea
                value={rule}
                disabled={running}
                onChange={(e) => {
                  setRule(e.target.value);
                  setRun(undefined);
                  setNotice("");
                }}
              />
            </label>
            <label>
              Input JSON
              <textarea
                value={input}
                disabled={running}
                onChange={(e) => {
                  setInput(e.target.value);
                  setRun(undefined);
                  setNotice("");
                }}
              />
            </label>
          </div>
          {run ? (
            <>
              <div className="summary">
                <strong>
                  {run.trace.result.isPassed ? "Match" : "Fallback"}
                </strong>
                <output>{JSON.stringify(run.trace.result)}</output>
                <span>{run.elapsed.toFixed(2)} ms</span>
              </div>
              <details>
                <summary>JavaScript example</summary>
                <pre>{run.code}</pre>
              </details>
              <RuleVisualizer key={rule} rule={run.rule} trace={run.trace} />
            </>
          ) : (
            <p>Review both documents before running. Only share public data.</p>
          )}
        </>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
