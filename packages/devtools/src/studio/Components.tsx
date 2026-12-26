import { useState, useEffect } from "react";
import type { StudioProps } from "./ui";
export function components(doc: Document) {
  return Array.from(
    doc.querySelectorAll<HTMLElement>("[data-rule-id]"),
    (el) => ({
      id: el.dataset.ruleId!,
      name: el.dataset.ruleComponent ?? el.localName,
      framework: el.dataset.ruleFramework ?? "DOM",
    }),
  );
}
export function useComponents(doc: Document) {
  const [rows, setRows] = useState(() => components(doc));
  useEffect(() => {
    const observer = new MutationObserver(() => setRows(components(doc)));
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-rule-id",
        "data-rule-component",
        "data-rule-framework",
      ],
    });
    return () => observer.disconnect();
  }, [doc]);
  return rows;
}
export default function Components({ select, state, options }: StudioProps) {
  const rows = useComponents(options.target?.ownerDocument ?? document);
  if (options.inspector?.componentMapping === false)
    return <p>Component mapping disabled</p>;
  return (
    <>
      {!rows.length && <p>No bound components</p>}
      {rows.map((r, i) => (
        <div className="heat" key={i}>
          {r.framework} · {r.name} →{" "}
          <button
            onClick={() => select(r.id)}
            disabled={!state.policies.some((p) => p.id === r.id)}
          >
            {r.id}
          </button>
        </div>
      ))}
    </>
  );
}
