import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { Code } from "../Explorer";
export function hidden(
  doc: Document,
  bindings: { id: string; component: string; visibleWhen?: boolean }[],
  runs: readonly Run[],
) {
  const nodes = Array.from(doc.querySelectorAll<HTMLElement>("[data-rule-id]"));
  const all = bindings.map((b) => ({
    ...b,
    el: nodes.find(
      (el) =>
        el.dataset.ruleId === b.id &&
        (el.dataset.ruleComponent ?? b.component) === b.component,
    ),
  }));
  for (const el of nodes)
    if (!all.some((a) => a.el === el))
      all.push({
        id: el.dataset.ruleId!,
        component: el.dataset.ruleComponent ?? el.localName,
        el,
      });
  return all.flatMap(({ el, id, component, visibleWhen = true }) => {
    let reason = !el
      ? "Not mounted"
      : el.matches(":disabled,[aria-disabled=true]")
        ? "Disabled"
        : "";
    for (let e = el; e; e = e.parentElement ?? undefined) {
      const style = doc.defaultView?.getComputedStyle(e);
      if (
        e.hidden ||
        e.getAttribute("aria-hidden") === "true" ||
        style?.display === "none" ||
        style?.visibility === "hidden"
      ) {
        reason = "Hidden";
        break;
      }
    }
    if (!reason) return [];
    const r = [...runs].reverse().find((item) => item.id === id);
    return [
      {
        id,
        component,
        reason,
        visibleWhen,
        decision: r?.error ?? r?.trace.result.isPassed ?? "Unknown",
        checks: r?.trace.steps.filter((s) => !s.isPassed),
      },
    ];
  });
}
export default function Hidden({ options, state }: StudioProps) {
  const items = hidden(document, options.inspector?.bindings ?? [], state.runs);
  return items.length ? (
    <>
      {items.map((v, i) => (
        <Code
          key={i}
          title={`${v.component} · ${v.reason} · ${v.id}`}
          value={v}
        />
      ))}
    </>
  ) : (
    <p>No hidden bindings detected.</p>
  );
}
