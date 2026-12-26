import type { ExecutionTrace } from "@usex/rule-engine";
export function shouldPause(
  path: string,
  continuing: boolean,
  breakpoints: ReadonlySet<string>,
) {
  return !continuing || breakpoints.has(path);
}
export function replayFrame(trace: ExecutionTrace, index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= trace.steps.length)
    throw new RangeError("Invalid frame");
  return {
    step: trace.steps[index],
    result: index === trace.steps.length - 1 ? trace.result : undefined,
  };
}
