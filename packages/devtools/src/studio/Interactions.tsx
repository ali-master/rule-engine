import type { StudioProps } from "./ui";
import type { Recorder } from "../runtime";
import { useSyncExternalStore, useState, useEffect } from "react";
import { activity } from "../activity";
export function recordActions(doc: Document, recorder: Recorder) {
  const win = doc.defaultView!;
  const listen = (e: Event) => {
    if (
      recorder.getSnapshot().paused ||
      e
        .composedPath()
        .some((el) => el instanceof Element && el.classList.contains("tool"))
    )
      return;
    const el = e.target as Element;
    activity(recorder).add({
      kind: "Action",
      label: e.type,
      at: Date.now(),
      ms: 0,
      rule:
        el.closest?.("[data-rule-id]")?.getAttribute("data-rule-id") ??
        undefined,
    });
  };
  const events = ["click", "change", "hashchange", "popstate"];
  events.forEach((k) => win.addEventListener(k, listen, true));
  return () => events.forEach((k) => win.removeEventListener(k, listen, true));
}
export default function Interactions({
  state,
  options,
  recorder,
  inspect,
}: StudioProps) {
  const [active, setActive] = useState(false);
  const feed = activity(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read).filter(
    (x) => x.kind === "Action",
  );
  useEffect(
    () =>
      active
        ? recordActions(options.target?.ownerDocument ?? document, recorder)
        : undefined,
    [active, options.target, recorder],
  );
  return (
    <>
      <button aria-pressed={active} onClick={() => setActive(!active)}>
        {active ? "Stop" : "Record interactions"}
      </button>
      {events.map((x, i) => (
        <div className="tracks" key={i}>
          <strong>
            {x.label} {x.rule}
          </strong>
          {state.runs
            .filter(
              (r) =>
                r.at >= x.at &&
                r.at < Math.min(x.at + 1000, events[i - 1]?.at ?? Infinity),
            )
            .map((r) => (
              <button key={r.key} onClick={() => inspect(r.key)}>
                #{r.key} {r.name}
              </button>
            ))}
        </div>
      ))}
    </>
  );
}
