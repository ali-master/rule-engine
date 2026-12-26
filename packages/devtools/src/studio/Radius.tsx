import { useComponents } from "./Components";
import { useState } from "react";
import { fields } from "./Galaxy";
import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
export function affected(s: Snapshot, key: string) {
  const ids = new Set<string>();
  for (const [field, set] of fields(s))
    if (field.replace(/^\$\./, "") === key.replace(/^\$\./, "") || set.has(key))
      for (const id of set) ids.add(id);
  return s.policies.filter((p) => ids.has(p.id) || p.id === key);
}
export default function Radius({
  state,
  policy,
  options,
  select,
}: StudioProps) {
  const [key, setKey] = useState(policy?.id ?? "");
  const rules = affected(state, key);
  const ids = new Set(rules.map((p) => p.id));
  const elements = useComponents(
    options.target?.ownerDocument ?? document,
  ).filter((row) => ids.has(row.id)).length;
  const tests = new Set(
    rules.flatMap((p) => options.linkedTests?.[p.id] ?? []),
  );
  return (
    <>
      <input
        aria-label="Field or rule ID"
        value={key}
        onChange={(e) => setKey(e.target.value)}
      />
      <p>
        {ids.size} rules · {new Set(rules.map((p) => p.group)).size} groups ·{" "}
        {elements} elements · {state.runs.filter((r) => ids.has(r.id)).length}{" "}
        calls · {tests.size} linked tests
      </p>
      <div className="tools">
        {rules.map((p) => (
          <button key={p.id} onClick={() => select(p.id)}>
            {p.name}
          </button>
        ))}
      </div>
      <p>{[...tests].join(", ")}</p>
    </>
  );
}
