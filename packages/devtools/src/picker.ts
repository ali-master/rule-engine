import type { Recorder } from "./runtime";
export const bindRule = (id: string) => ({ "data-rule-id": id });
export function pickRule(
  doc: Document,
  recorder: Recorder,
  finish: (id?: string) => void,
) {
  const box = doc.createElement("div");
  const label = doc.createElement("span");
  box.style.cssText =
    "position:fixed;z-index:2147483647;pointer-events:none;border:2px solid #9a79fa;border-radius:10px;background:#a791ff21;box-sizing:border-box;display:none";
  label.style.cssText =
    "position:fixed;padding:5px 9px;border-radius:7px;background:#241d3f;color:white;font:600 12px/18px system-ui;max-width:90vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 6px 15px #16122930";
  box.append(label);
  doc.body.append(box);
  function target(e: Event) {
    return e
      .composedPath()
      .find(
        (el): el is Element =>
          "getAttribute" in el &&
          !!(el as Element).getAttribute("data-rule-id"),
      );
  }
  function move(e: Event) {
    const el = target(e);
    if (!el) {
      box.style.display = "none";
      return;
    }
    const id = el.getAttribute("data-rule-id");
    const { policies, runs } = recorder.getSnapshot();
    const p = policies.find((v) => v.id === id);
    const run = [...runs].reverse().find((v) => v.id === id);
    const { top, left, width, height, bottom } = el.getBoundingClientRect();
    Object.assign(box.style, {
      display: "block",
      top: `${top}px`,
      left: `${left}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    label.textContent = `${p?.name ?? id} · ${
      run?.error ??
      (run ? (run.trace.result.isPassed ? "Matched" : "Fallback") : "No run")
    }`;
    label.style.top = `${top > 36 ? top - 33 : bottom + 4}px`;
    label.style.left = `${Math.max(
      4,
      Math.min(left, doc.documentElement.clientWidth - label.offsetWidth - 5),
    )}px`;
  }
  function click(e: Event) {
    const id = target(e)?.getAttribute("data-rule-id");
    if (!id) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    finish(id);
  }
  function escape(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopImmediatePropagation();
      finish();
    }
  }
  doc.addEventListener("pointermove", move, true);
  doc.addEventListener("click", click, true);
  doc.addEventListener("keydown", escape, true);
  return () => {
    box.remove();
    doc.removeEventListener("pointermove", move, true);
    doc.removeEventListener("click", click, true);
    doc.removeEventListener("keydown", escape, true);
  };
}
export const bindComponent = (name: string, id: string, framework = "DOM") => ({
  ...bindRule(id),
  "data-rule-component": name,
  "data-rule-framework": framework,
});
