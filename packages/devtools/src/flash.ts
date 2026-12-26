import type { Run } from "./runtime";
import type { DevtoolsPlugin } from "./plugins";
export function flash(r: Run, doc: Document) {
  if (doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    return;
  for (const el of doc.querySelectorAll<HTMLElement>("[data-rule-id]")) {
    if (el.dataset.ruleId !== r.id) continue;
    const color = r.error
      ? "#fa718c"
      : r.trace.result.isPassed
        ? "#55e2b7"
        : "#f5ba66";
    el.animate?.(
      [
        { outline: `3px solid ${color}`, outlineOffset: "0px" },
        { outline: "1px solid transparent", outlineOffset: "8px" },
      ],
      { duration: 420, easing: "ease-out" },
    );
  }
}
export const flashPlugin: DevtoolsPlugin = {
  id: "usex.flash",
  setup({ onRun }) {
    if (typeof document !== "undefined") onRun((r) => flash(r, document));
  },
};
