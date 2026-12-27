import type { StudioProps } from "./ui";
import type { Policy } from "../runtime";
import { canonical } from "./Duplicates";
import { useState } from "react";
export function baseline(
  policies: readonly Policy[],
  config: StudioProps["options"],
) {
  return new Map([
    [
      "Settings",
      canonical([
        config.environment,
        config.recording,
        config.discovery,
        config.allowOverrides,
        config.privacy,
      ]),
    ],
    ...policies.map(
      (p) =>
        [`Rule ${p.id}`, canonical([p.rule, p.revision])] as [string, string],
    ),
  ]);
}
export function deviations(a: Map<string, string>, b: Map<string, string>) {
  return [...new Set([...a.keys(), ...b.keys()])].filter(
    (k) => a.get(k) !== b.get(k),
  );
}
export default function Integrity({ state, options }: StudioProps) {
  const current = baseline(state.policies, options);
  const [base, setBase] = useState(() => current);
  const diff = deviations(base, current);
  return (
    <div className="scene">
      <small>{diff.length} changes</small>
      {diff.map((k) => (
        <p className="warn" key={k}>
          {k}
        </p>
      ))}
      <button onClick={() => setBase(current)}>Capture baseline</button>
    </div>
  );
}
