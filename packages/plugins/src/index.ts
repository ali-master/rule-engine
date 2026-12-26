import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
} from "@usex/rule-engine";
import type { RuleBuilder } from "@usex/rule-engine-builder";
import type { RuleVisualizerProps } from "@usex/rule-engine-visualizer";
import type { ComponentProps } from "react";
type BuilderProps = ComponentProps<typeof RuleBuilder>;
export interface Plugin {
  id: string;
  before?: (rule: RuleType, input: CriteriaObject) => CriteriaObject;
  after?: (result: Readonly<EvaluationResult>) => void;
  builder?: (props: BuilderProps) => BuilderProps;
  visualizer?: (props: RuleVisualizerProps) => RuleVisualizerProps;
}
export function plugins() {
  const entries = new Map<string, Plugin>();
  return {
    use(plugin: Plugin) {
      const id = plugin.id;
      if (!id.trim() || entries.has(id))
        throw new Error("Invalid or duplicate plugin");
      entries.set(id, plugin);
      return () => {
        if (entries.get(id) === plugin) entries.delete(id);
      };
    },
    builder(props: BuilderProps): BuilderProps {
      return [...entries.values()].reduce(
        (p, ext) => ext.builder?.(p) ?? p,
        props,
      );
    },
    visualizer(props: RuleVisualizerProps) {
      return [...entries.values()].reduce(
        (p, ext) => ext.visualizer?.(p) ?? p,
        props,
      );
    },
    async evaluate(rule: RuleType, input: CriteriaObject) {
      const active = [...entries.values()];
      const prepared = active.reduce(
        (data, ext) => ext.before?.(structuredClone(rule), data) ?? data,
        structuredClone(input),
      );
      const result = await RuleEngine.getInstance().compile(rule)(prepared);
      for (const ext of active) ext.after?.(structuredClone(result));
      return result;
    },
  };
}
