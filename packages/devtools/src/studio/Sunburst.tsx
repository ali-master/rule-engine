import type { StudioProps } from "./ui";
import type { RuleType } from "@usex/rule-engine";
import { checks } from "@usex/rule-engine-testing/browser";
import { useState } from "react";
export function rings(rule: RuleType, root = "$") {
  const { groups, leaves } = checks(rule);
  const paths = [...groups, ...leaves.map((x) => x.path)];
  const arcs: { path: string; depth: number; from: number; to: number }[] = [];
  function walk(parent: string, depth: number, from: number, to: number) {
    const children = paths.filter(
      (p) =>
        p.startsWith(`${parent}.`) &&
        !paths.some((a) => a.startsWith(`${parent}.`) && p.startsWith(`${a}.`)),
    );
    children.forEach((path, i) => {
      const size = (to - from) / children.length;
      const a = from + i * size;
      arcs.push({ path, depth, from: a, to: a + size });
      walk(path, depth + 1, a, a + size);
    });
  }
  walk(root, 1, 0, 1);
  return arcs;
}
export default function Sunburst({ policy }: StudioProps) {
  const [root, setRoot] = useState("$");
  const arcs = policy ? rings(policy.rule, root) : [];
  const w = 124 / (1 + Math.max(1, ...arcs.map((a) => a.depth)));
  return (
    <div className="scene">
      <button onClick={() => setRoot("$")}>Root · {root}</button>
      <svg className="chart" viewBox="0 0 300 300">
        {arcs.map(({ depth, from, to, path }, i) => (
          <circle
            key={path}
            style={{ cursor: "pointer" }}
            onClick={() => setRoot(path)}
            cx="150"
            cy="150"
            r={14 + depth * w}
            fill="none"
            transform="rotate(-90 150 150)"
            pathLength="1"
            strokeDasharray={`${(to - from) * 0.98} 1`}
            strokeDashoffset={-from}
            strokeWidth={w * 0.92}
            stroke={`hsl(${(160 + i * 39) % 360} 68% 68%)`}
          >
            <title>{path}</title>
          </circle>
        ))}
      </svg>
      <div className="tracks">
        {arcs.map((a) => (
          <button key={a.path} onClick={() => setRoot(a.path)}>
            {a.path}
          </button>
        ))}
      </div>
    </div>
  );
}
