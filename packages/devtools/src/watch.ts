import { RuleEngine, Evaluator } from "@usex/rule-engine";
import type { Constraint } from "@usex/rule-engine";
import type { Run, Recorder } from "./runtime";
import type { DevtoolsPlugin } from "./plugins";
export const watchStore = new WeakMap<Recorder, Constraint>();
export async function watchMatch(r: Run, c: Constraint) {
  const rule = { conditions: { and: [c] } };
  if (!r.input || !RuleEngine.validate(rule).isValid) return false;
  return (await new Evaluator().trace(rule, structuredClone(r.input))).result
    .isPassed;
}
export function watches(items: Constraint[] = []): DevtoolsPlugin {
  return {
    id: "usex.watch",
    setup({ recorder, notify, onRun }) {
      onRun((r) => {
        const current = watchStore.get(recorder);
        for (const c of current ? [...items, current] : items)
          void watchMatch(r, c)
            .then((hit) => {
              if (hit) notify(`Watch · ${c.field} · ${r.name} #${r.key}`);
            })
            .catch(() => notify(`Watch failed · ${c.field}`));
      });
      return () => {
        watchStore.delete(recorder);
      };
    },
  };
}
