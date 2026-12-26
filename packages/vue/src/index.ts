import { watch, shallowRef } from "vue";
import type { Ref } from "vue";
import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  ExecutionTrace,
  CriteriaObject,
} from "@usex/rule-engine";
function watchRule(rule: Ref<RuleType>, input: Ref<CriteriaObject>) {
  const pending = shallowRef(true);
  const trace = shallowRef<ExecutionTrace>();
  const error = shallowRef<unknown>();
  const stop = watch(
    [rule, input],
    async ([policy, data], _, cleanup) => {
      let current = true;
      cleanup(() => {
        current = false;
      });
      pending.value = true;
      trace.value = undefined;
      error.value = undefined;
      try {
        const run = await RuleEngine.getInstance().trace(policy, data);
        if (current) trace.value = run;
      } catch (e) {
        if (current) error.value = e;
      } finally {
        if (current) pending.value = false;
      }
    },
    { immediate: true, deep: true },
  );
  return { pending, trace, error, stop };
}

export { watchRule as useRule };
