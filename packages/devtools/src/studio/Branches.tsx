import { useState } from "react";
import { json } from "../model";
import { simulate } from "../Playground";
import { Job } from "./ui";
import type { StudioProps } from "./ui";
interface Branch {
  parent: number;
  input: string;
  rule: string;
}
export function fork(
  nodes: Branch[],
  parent: number,
  input: string,
  rule: string,
) {
  if (!nodes[parent]) throw new Error("Unknown branch");
  return [...nodes, { parent, input, rule }];
}
export default function Branches({ policy, run }: StudioProps) {
  const [nodes, setNodes] = useState<Branch[]>(() => [
    { parent: -1, rule: json(policy?.rule), input: json(run?.input ?? {}) },
  ]);
  const [active, setActive] = useState(0);
  const [draft, setDraft] = useState(nodes[0]);
  return (
    <>
      <div className="tools">
        {nodes.map((n, i) => (
          <button
            key={i}
            aria-pressed={i === active}
            onClick={() => {
              setActive(i);
              setDraft(n);
            }}
          >
            {i ? `#${n.parent} → #${i}` : "Root #0"}
          </button>
        ))}
      </div>
      <div className="drafts">
        {(["rule", "input"] as const).map((k) => (
          <label key={k}>
            {k}
            <textarea
              value={draft[k]}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="tools">
        <button
          onClick={() => {
            setNodes(fork(nodes, active, draft.input, draft.rule));
            setActive(nodes.length);
          }}
        >
          Fork #{active}
        </button>
        <Job
          key={active}
          label="Run draft"
          run={() => simulate(draft.rule, draft.input)}
        />
      </div>
    </>
  );
}
