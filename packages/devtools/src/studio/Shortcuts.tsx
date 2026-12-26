import { matchesKey } from "../settings";
import type { StudioProps } from "./ui";
import type { DevtoolsConfig } from "../mount";
export function bindings(s: DevtoolsConfig["shortcuts"] = {}) {
  return {
    previousTab: s.previousTab ?? "Alt+ArrowLeft",
    nextTab: s.nextTab ?? "Alt+ArrowRight",
    previousRun: s.previousRun ?? "Alt+ArrowUp",
    nextRun: s.nextRun ?? "Alt+ArrowDown",
  };
}
export function nav(e: KeyboardEvent, s: DevtoolsConfig["shortcuts"]) {
  const target = e.composedPath()[0] as HTMLElement | undefined;
  if (
    e.defaultPrevented ||
    target?.isContentEditable ||
    target?.closest?.("input,textarea,select,[role=textbox]")
  )
    return;
  const entry = Object.entries(bindings(s)).find(([, chord]) =>
    matchesKey(e, chord),
  );
  if (entry)
    return {
      tab: entry[0].endsWith("Tab"),
      move: entry[0].startsWith("next") ? 1 : -1,
    };
  const tool = Object.entries(s?.actions ?? {}).find(([chord]) =>
    matchesKey(e, chord),
  )?.[1];
  if (tool) return { tool };
}
export default function Shortcuts({ options: { shortcuts: s } }: StudioProps) {
  const rows = Object.entries({
    toggle: s?.toggle ?? "Alt+R",
    pause: s?.pause ?? "Alt+P",
    search: s?.search ?? "Mod+K",
    ...bindings(s),
  });
  return (
    <>
      {[
        ...rows,
        ...Object.entries(s?.actions ?? {}).map(([k, v]) => [v, k]),
      ].map(([label, key]) => (
        <div className="row" key={label + key}>
          {label}
          <kbd>{key}</kbd>
        </div>
      ))}
    </>
  );
}
