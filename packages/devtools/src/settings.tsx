import { useState, useEffect } from "react";
import type { DevtoolsConfig } from "./mount";
export const themes = [
  "midnight",
  "light",
  "dark",
  "auto",
  "obsidian",
  "aurora",
  "daylight",
  "graphite",
  "glass",
  "custom",
] as const;
export interface Appearance {
  font?: string;
  theme?: (typeof themes)[number];
  accentColor?: string;
  animations?: boolean;
  glass?: boolean;
  radius?: "small" | "medium" | "large";
  density?: "compact" | "comfortable";
  tokens?: Partial<
    Record<"ink" | "bg" | "card" | "line" | "muted" | "accent" | "soft", string>
  >;
}
export function matchesKey(e: KeyboardEvent, chord: string) {
  const parts = chord.toLowerCase().split("+");
  return (
    !e.repeat &&
    e.key.toLowerCase() === parts.at(-1) &&
    e.altKey === parts.includes("alt") &&
    (e.metaKey || e.ctrlKey) === parts.includes("mod") &&
    e.shiftKey === parts.includes("shift")
  );
}
export function useLayout(options: DevtoolsConfig) {
  const key = "usex.rules.layout.v1";
  const defaults = {
    theme: options.appearance?.theme ?? "midnight",
    height: options.panel?.height ?? "48vh",
    position: options.dock?.position ?? "bottom-center",
    compact: options.appearance?.density === "compact",
    pins: [] as string[],
    stars: [] as string[],
    motion: options.appearance?.animations !== false,
  };
  const remember = options.panel?.rememberLayout;
  const [layout, setLayout] = useState<typeof defaults>(() => {
    if (remember)
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "null");
        if (
          saved &&
          [saved.pins, saved.stars].every(
            (items) =>
              items === undefined ||
              (Array.isArray(items) &&
                items.every((v) => typeof v === "string")),
          ) &&
          themes.includes(saved.theme) &&
          typeof saved.height === "string" &&
          ["bottom-center", "bottom-left", "bottom-right"].includes(
            saved.position,
          )
        )
          return { ...defaults, ...saved };
      } catch {
        /* Storage is optional */
      }
    return defaults;
  });
  useEffect(() => {
    if (remember)
      try {
        localStorage.setItem(key, JSON.stringify(layout));
      } catch {
        /* Private browsing */
      }
  }, [remember, layout]);
  return {
    layout,
    change: (patch: Partial<typeof defaults>) =>
      setLayout((old) => ({ ...old, ...patch })),
    reset: () => setLayout(defaults),
  };
}
export function Settings({
  layout,
  change,
  reset,
}: ReturnType<typeof useLayout>) {
  return (
    <>
      <h2>Preferences</h2>
      <h4>Color theme</h4>
      <div className="themes">
        {themes.map((theme) => (
          <button
            key={theme}
            data-theme={theme}
            aria-pressed={theme === layout.theme}
            onClick={() => change({ theme })}
          >
            <i />
            {theme}
          </button>
        ))}
      </div>
      <h4>Dock position</h4>
      <div className="tools">
        {(["bottom-left", "bottom-center", "bottom-right"] as const).map(
          (position) => (
            <button
              key={position}
              aria-pressed={position === layout.position}
              onClick={() => change({ position })}
            >
              {position.slice(7)}
            </button>
          ),
        )}
      </div>
      <div className="tools">
        <button
          aria-pressed={layout.compact}
          onClick={() => change({ compact: !layout.compact })}
        >
          Compact spacing
        </button>
        <button
          aria-pressed={layout.motion}
          onClick={() => change({ motion: !layout.motion })}
        >
          Animations
        </button>
        <button onClick={reset}>Restore defaults</button>
      </div>
    </>
  );
}
