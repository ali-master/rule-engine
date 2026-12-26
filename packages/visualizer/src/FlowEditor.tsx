import { useState } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { createRuleGraph } from "./graph";
import { RuleVisualizer } from "./RuleVisualizer";

type Edit = "replace" | "append" | "remove" | "earlier" | "later";

export function editNode(
  rule: RuleType,
  path: string,
  action: Edit,
  value?: unknown,
): RuleType {
  let draft = structuredClone(rule);
  const node = createRuleGraph(draft).nodes.find((n) => n.id === path);
  if (!node) throw new Error("Unknown node");
  const current = node.data.source;
  if (action === "append") {
    if (path === "$") {
      const routes = Array.isArray(draft.conditions)
        ? draft.conditions
        : [draft.conditions];
      draft.conditions = [
        ...routes,
        structuredClone(value) as (typeof routes)[number],
      ];
    } else if (Array.isArray(current)) current.push(structuredClone(value));
    else throw new Error("Select the root or a group array");
  } else if (path === "$" && action === "replace")
    draft = structuredClone(value) as RuleType;
  else {
    const parts = path
      .slice(2)
      .split(/[.[\]]/)
      .filter(Boolean);
    const key = parts.pop()!;
    const parent = parts.reduce<Record<string, unknown>>(
      (target, part) => target[part] as Record<string, unknown>,
      draft as unknown as Record<string, unknown>,
    );
    if (action === "replace") parent[key] = structuredClone(value);
    else if (Array.isArray(parent)) {
      const index = Number(key);
      const target = index + (action === "earlier" ? -1 : 1);
      if (action === "remove") parent.splice(index, 1);
      else if (target < 0 || target >= parent.length)
        throw new Error("Already at the boundary");
      else [parent[index], parent[target]] = [parent[target], parent[index]];
    } else throw new Error("Select a list item");
  }
  createRuleGraph(draft);
  if (!RuleEngine.validate(draft).isValid)
    throw new Error(
      "Invalid rule. Check the selected group and its operators.",
    );
  return draft;
}

export function FlowEditor({
  rule,
  onChange,
}: {
  rule: RuleType;
  onChange: (rule: RuleType) => void;
}) {
  const [selection, setSelection] = useState<{
    rule: RuleType;
    path: string;
    value: unknown;
  }>();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const selected = selection?.rule === rule ? selection : undefined;
  function select(path: string, value: unknown) {
    setSelection({ path, rule, value });
    setText(JSON.stringify(value, null, 2));
    setError("");
  }
  function apply(action: Edit) {
    if (!selected) return;
    let next: RuleType;
    try {
      next = editNode(
        rule,
        selected.path,
        action,
        action === "replace" || action === "append"
          ? JSON.parse(text)
          : undefined,
      );
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setSelection(undefined);
    setError("");
    onChange(next);
  }
  return (
    <div className="rv-editor">
      <button type="button" onClick={() => select("$", rule)}>
        Edit routes
      </button>{" "}
      Select a node to edit. Use JSON structure to select group arrays.
      {selected && (
        <fieldset>
          <legend>{selected.path}</legend>
          <textarea
            rows={6}
            aria-label="Node JSON"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="button" onClick={() => apply("replace")}>
            Replace node
          </button>
          {(selected.path === "$" || Array.isArray(selected.value)) && (
            <button type="button" onClick={() => apply("append")}>
              Append JSON as child
            </button>
          )}
          {selected.path.endsWith("]") &&
            (["earlier", "later", "remove"] as const).map((action) => (
              <button type="button" key={action} onClick={() => apply(action)}>
                {action}
              </button>
            ))}
          <button type="button" onClick={() => setSelection(undefined)}>
            Cancel
          </button>
          {error && <p role="alert">{error}</p>}
        </fieldset>
      )}
      <RuleVisualizer
        key={JSON.stringify(rule)}
        rule={rule}
        onNodeSelect={select}
      />
    </div>
  );
}
