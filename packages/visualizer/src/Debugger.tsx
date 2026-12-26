import { shouldPause } from "./reports";
import { useState, useRef, useEffect } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { TraceStep, RuleType, CriteriaObject } from "@usex/rule-engine";

export function RuleDebugger({
  rule,
  input,
}: {
  rule: RuleType;
  input: CriteriaObject;
}) {
  const [paths, setPaths] = useState("");
  const [steps, setSteps] = useState<Readonly<TraceStep>[]>([]);
  const [cursor, setCursor] = useState(-1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const resumeRef = useRef<((all: boolean) => void) | undefined>(undefined);
  const sessionRef = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      sessionRef.current?.abort();
      sessionRef.current = null;
    },
    [],
  );
  async function start() {
    const controller = new AbortController();
    sessionRef.current = controller;
    setSteps([]);
    setPending(true);
    setCursor(-1);
    setMessage("Running");
    const breakpoints = new Set(paths.split(",").map((text) => text.trim()));
    let continuing = false;
    const history: Readonly<TraceStep>[] = [];
    try {
      const trace = await RuleEngine.getInstance().trace(rule, input, {
        onStep: async (step) => {
          controller.signal.throwIfAborted();
          history.push(step);
          if (!shouldPause(step.path, continuing, breakpoints)) return;
          setSteps([...history]);
          setCursor(history.length - 1);
          setMessage("Paused");
          await new Promise<void>((resolve, reject) => {
            const abort = () => reject(new Error("Stopped"));
            controller.signal.addEventListener("abort", abort, { once: true });
            resumeRef.current = (all) => {
              controller.signal.removeEventListener("abort", abort);
              continuing = all;
              resolve();
            };
          });
        },
      });
      if (sessionRef.current === controller) {
        setSteps(trace.steps);
        setCursor(trace.steps.length - 1);
        setMessage(JSON.stringify(trace.result));
      }
    } catch (e) {
      if (sessionRef.current === controller)
        setMessage(e instanceof Error ? e.message : "Evaluation failed");
    } finally {
      if (sessionRef.current === controller) {
        resumeRef.current = undefined;
        setPending(false);
      }
    }
  }
  function proceed(all: boolean) {
    if (!all && cursor < steps.length - 1) {
      setCursor(cursor + 1);
      return;
    }
    const next = resumeRef.current;
    resumeRef.current = undefined;
    setMessage("Running");
    next?.(all);
  }
  return (
    <section aria-label="Rule debugger">
      <label>
        Breakpoints
        <input
          disabled={pending}
          value={paths}
          onChange={(event) => setPaths(event.target.value)}
        />
      </label>
      <button type="button" disabled={pending} onClick={start}>
        Start
      </button>
      <button
        type="button"
        disabled={cursor < 1}
        onClick={() => setCursor(cursor - 1)}
      >
        Back
      </button>
      <button
        type="button"
        disabled={cursor >= steps.length - 1 && message !== "Paused"}
        onClick={() => proceed(false)}
      >
        Next
      </button>
      <button
        type="button"
        disabled={message !== "Paused"}
        onClick={() => proceed(true)}
      >
        Continue
      </button>
      <button
        type="button"
        disabled={!pending}
        onClick={() => sessionRef.current?.abort()}
      >
        Stop
      </button>
      <output>{message}</output>
      <pre>{JSON.stringify(steps[cursor], null, 2)}</pre>
    </section>
  );
}
