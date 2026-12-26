import type { RuleType } from "@usex/rule-engine";
import { RuleVisualizer } from "./RuleVisualizer";
import { compareGraphs } from "./reports";
export function VisualDiff({
  before,
  after,
}: {
  before: RuleType;
  after: RuleType;
}) {
  const { left, right } = compareGraphs(before, after);
  return (
    <section aria-label="Policy changes">
      <ul>
        {[...new Map([...left, ...right])].map(([path, mark]) => (
          <li key={path}>
            {mark.label} · {path}
          </li>
        ))}
      </ul>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(min(520px,100%),1fr))",
          gap: 12,
        }}
      >
        <RuleVisualizer rule={before} highlights={left} title="Before" />
        <RuleVisualizer rule={after} highlights={right} title="After" />
      </div>
    </section>
  );
}
