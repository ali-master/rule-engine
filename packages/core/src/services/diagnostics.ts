import type { RuleType, Criteria } from "@root/types";
import type { TraceStep } from "./evaluator";

export type EvaluationMode =
  | "evaluate"
  | "compiled"
  | "trace"
  | "capture"
  | "incremental"
  | "matches"
  | "truth";
export interface EvaluationEvent {
  id: number;
  engine: object;
  mode: EvaluationMode;
  rule: RuleType;
  input: Criteria;
  resolved?: Criteria;
  startedAt: number;
  durationMs: number;
  mutationMs: number;
  cache: "off" | "hit" | "miss";
  facts: { name: string; durationMs: number; index: number }[];
  steps: TraceStep[][];
  phase: "start" | "complete" | "error";
  result?: unknown;
  error?: unknown;
  checking?: {
    path: string;
    field: string;
    operator: string;
    expectedType: string;
    actualType?: string;
  };
}
type Listener = (event: Readonly<EvaluationEvent>) => void;
const listeners = new Set<Listener>();
let sequence = 0;
/** Trusted, synchronous diagnostics. Treat payloads as borrowed, read-only application data. */
export function observeEvaluations(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function notify(event: EvaluationEvent) {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      /* Observers must never change an application decision. */
    }
  }
}

export function beginEvaluation(
  engine: object,
  mode: EvaluationMode,
  rule: RuleType,
  input: Criteria,
) {
  if (!listeners.size) return;
  const event: EvaluationEvent = {
    id: ++sequence,
    engine,
    mode,
    rule,
    input,
    startedAt: Date.now(),
    durationMs: 0,
    mutationMs: 0,
    cache: "off",
    facts: [],
    steps: [],
    phase: "start",
  };
  notify({ ...event });
  const start = performance.now();
  return new Observation(event, start);
}
export class Observation {
  constructor(
    readonly event: EvaluationEvent,
    private readonly start: number,
  ) {}
  record(rule: RuleType, steps: TraceStep[] = []) {
    this.event.steps.push(steps);
    return {
      steps,
      observation: this as Observation,
      includeValues: true,
      indexed: Array.isArray(rule.conditions),
    };
  }
  finish<T>(value: T) {
    notify({
      ...this.event,
      phase: "complete",
      durationMs: performance.now() - this.start,
      result: value,
    });
    return value;
  }
  fail(error: unknown) {
    notify({
      ...this.event,
      phase: "error",
      durationMs: performance.now() - this.start,
      error,
    });
  }
}
