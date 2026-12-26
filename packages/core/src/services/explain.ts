import type { ExecutionTrace } from "./evaluator";

const gates: Record<string, [string, string]> = {
  and: ["At least one check failed", "All checks passed"],
  or: ["No check passed", "At least one check passed"],
  none: ["At least one check passed", "No check passed"],
};

export function explain(trace: ExecutionTrace): string {
  const reasons = trace.steps.map((step) => {
    if (step.kind === "default")
      return "No route matched. The engine used the fallback.";
    const outcome = step.isPassed ? "passed" : "failed";
    if (step.kind === "group") {
      const gate = step.operator!;
      return `${step.path} · ${gate.toUpperCase()} ${outcome}. ${gates[gate]?.[Number(step.isPassed)] ?? "Group evaluated"}.`;
    }
    const comparison = step.operator!.replaceAll("-", " ");
    return `${step.path} · The ${comparison} check on ${step.field} ${outcome}.`;
  });
  const selected = trace.steps.at(-1);
  if (trace.result.isPassed && selected)
    reasons.push(
      `The engine selected ${selected.path}, the first matching route.`,
    );
  return reasons.join("\n");
}
