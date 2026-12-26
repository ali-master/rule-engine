import type { EvaluationResult } from "@usex/rule-engine";
export type Task<T> = () => Promise<T>;
export class Actions<I, O> {
  private handlers = new Map<string, (input: I) => Promise<O>>();
  register(name: string, handler: (input: I) => Promise<O>) {
    if (!name.trim() || this.handlers.has(name))
      throw new Error("Invalid or duplicate action");
    this.handlers.set(name, handler);
    return this;
  }
  async dispatch(decision: EvaluationResult<string>, input: I) {
    if (!decision.isPassed) return;
    const handler = this.handlers.get(decision.value);
    if (!handler) throw new Error("Unknown action");
    return handler(input);
  }
}

export async function pipeline<T>(
  stages: readonly (Task<T> | readonly Task<T>[])[],
) {
  const results: T[][] = [];
  for (const stage of stages)
    results.push(
      typeof stage === "function"
        ? [await stage()]
        : await Promise.all(stage.map((task) => task())),
    );
  return results;
}
