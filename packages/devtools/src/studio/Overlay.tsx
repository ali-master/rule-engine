import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useState, useEffect } from "react";
export function reason(r: Run) {
  const s = r.trace.steps.find((x) => !x.isPassed && x.field);
  return (
    r.error ??
    (r.trace.result.isPassed ? "Match" : "Fallback") +
      (s ? ` · ${s.field} ${s.operator} failed` : "")
  );
}
export default function Overlay({ state, options }: StudioProps) {
  const [live, setLive] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    if (!live) return;
    const doc = options.target?.ownerDocument ?? document;
    const layer = doc.createElement("div");
    doc.body.append(layer);
    function draw() {
      const missing: string[] = [];
      layer.replaceChildren();
      for (const el of doc.querySelectorAll<HTMLElement>("[data-rule-id]")) {
        const r = [...state.runs]
          .reverse()
          .find((x) => x.id === el.dataset.ruleId);
        if (!r) continue;
        const rect = el.getBoundingClientRect();
        if (
          !rect.width ||
          !rect.height ||
          getComputedStyle(el).visibility === "hidden"
        ) {
          missing.push(`${r.name} · ${reason(r)}`);
          continue;
        }
        const tag = doc.createElement("span");
        tag.textContent = `${
          el.matches(":disabled,[aria-disabled=true]") ? "Disabled" : "Visible"
        } · ${reason(r)}`;
        tag.style.cssText =
          "position:fixed;z-index:2147483647;pointer-events:none;background:#221944;color:#f6eeff;padding:5px 9px;border:1px solid #aa96ff;border-radius:8px;font:12px system-ui";
        tag.style.left = `${rect.left}px`;
        tag.style.top = `${Math.max(0, rect.top - 26)}px`;
        layer.append(tag);
      }
      setHidden(missing);
    }
    const timer = setInterval(draw, 400);
    doc.addEventListener("scroll", draw, true);
    return () => {
      clearInterval(timer);
      doc.removeEventListener("scroll", draw, true);
      layer.remove();
    };
  }, [state, live, options.target]);
  return (
    <>
      <button aria-pressed={live} onClick={() => setLive(!live)}>
        {live ? "Stop labels" : "Start labels"}
      </button>
      {live && hidden.map((x, i) => <p key={i}>Hidden · {x}</p>)}
    </>
  );
}
