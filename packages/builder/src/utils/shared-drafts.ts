import type { Doc } from "yjs";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
export function sharedDrafts(doc: Doc, policyId: string) {
  const drafts = doc.getMap<RuleType>(`rule:${policyId}`);
  const read = () =>
    [...drafts.entries()].map(([id, rule]) => ({
      id,
      rule: structuredClone(rule),
      valid: RuleEngine.validate(rule).isValid,
    }));
  return {
    read,
    publish(rule: RuleType, replaces: readonly string[]) {
      const snapshot = JSON.parse(JSON.stringify(rule));
      if (!RuleEngine.validate(snapshot).isValid)
        throw new Error("Invalid draft");
      const id = crypto.randomUUID();
      doc.transact(() => {
        for (const previous of replaces) drafts.delete(previous);
        drafts.set(id, snapshot);
      });
      return id;
    },
    subscribe(listener: (choices: ReturnType<typeof read>) => void) {
      const update = () => listener(read());
      drafts.observe(update);
      update();
      return () => drafts.unobserve(update);
    },
  };
}
