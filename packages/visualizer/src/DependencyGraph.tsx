import type { RuleType } from "@usex/rule-engine";
import { dependencies } from "./reports";
export function DependencyGraph({
  rules,
}: {
  rules: Readonly<Record<string, RuleType>>;
}) {
  return (
    <ul aria-label="Field dependencies">
      {[...dependencies(rules)].map(([field, consumers]) => (
        <li key={field}>
          <code>{field}</code> → {[...consumers].join(", ")}
        </li>
      ))}
    </ul>
  );
}
