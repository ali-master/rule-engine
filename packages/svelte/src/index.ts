import { derived } from "svelte/store";
import type { Readable } from "svelte/store";
import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
} from "@usex/rule-engine";
export type State<T> =
  | { pending: true }
  | { pending: false; result: EvaluationResult<T> }
  | { pending: false; error: unknown };
export function decisionStore<T>(
  rule: RuleType<T>,
  input: Readable<CriteriaObject>,
): Readable<State<T>> {
  const run = RuleEngine.getInstance().compile(rule);
  return derived(
    input,
    (value, set: (state: State<T>) => void) => {
      let active = true;
      set({ pending: true });
      run(value).then(
        (result) => {
          if (active) set({ pending: false, result });
        },
        (error) => {
          if (active) set({ pending: false, error });
        },
      );
      return () => {
        active = false;
      };
    },
    { pending: true } as State<T>,
  );
}
