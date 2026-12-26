import type { TraceStep, ExecutionTrace } from "@usex/rule-engine";
export function milliseconds(ms: number) {
  return ms > 0 && ms < 0.01 ? "<0.01" : ms.toFixed(2);
}
export function display(step: TraceStep) {
  if (step.kind === "group")
    return `${(step.operator ?? "group").toUpperCase()} group`;
  return step.field?.replace(/^\$\./, "") ?? "Default";
}
export function json(value: unknown) {
  try {
    return (
      JSON.stringify(
        value,
        (_, v) => (typeof v === "bigint" ? String(v) : v),
        2,
      ) ?? "undefined"
    );
  } catch {
    return "[Not serializable]";
  }
}
// Groups close after their children. Recover relative starts without charging nested time twice.
export function layout(trace: ExecutionTrace) {
  const spans = trace.steps.map((step) => ({ step, start: 0, end: 0 }));
  const stack: number[] = [];
  let elapsed = 0;
  let slowest = 0;
  let max = -1;
  for (const [i, span] of spans.entries()) {
    const { step } = span;
    span.start = elapsed;
    if (step.kind === "group") {
      while (
        stack.length &&
        spans[stack.at(-1)!].step.path.startsWith(`${step.path}.`)
      ) {
        span.start = spans[stack.pop()!].start;
      }
    } else if (step.kind === "constraint" && step.durationMs > max) {
      slowest = i;
      max = step.durationMs;
    }
    span.end = Math.max(elapsed, span.start + step.durationMs);
    elapsed = span.end;
    stack.push(i);
  }
  return { spans, elapsed, slowest };
}
