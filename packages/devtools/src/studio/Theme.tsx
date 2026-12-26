import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
import type { Appearance } from "../settings";
export function appearance(base: Appearance, patch: Appearance) {
  return { ...base, ...patch };
}
export default function Theme({ options, preview }: StudioProps) {
  const value = options.appearance ?? {};
  function update(patch: Appearance) {
    preview(appearance(value, patch));
  }
  return (
    <>
      <div className="themes">
        {["#a58bff", "#21c9ae", "#fa7897", "#faa544", "#52afff"].map((c) => (
          <button
            key={c}
            aria-pressed={c === value.accentColor}
            onClick={() => update({ accentColor: c })}
          >
            <i style={{ background: c }} />
            {c}
          </button>
        ))}
      </div>
      <div className="tools">
        <label>
          Custom{" "}
          <input
            type="color"
            value={value.accentColor ?? "#a58bff"}
            onChange={(e) => update({ accentColor: e.target.value })}
          />
        </label>
        {["system-ui", "ui-monospace", "Georgia"].map((font) => (
          <button
            style={{ fontFamily: font }}
            key={font}
            aria-pressed={value.font === font}
            onClick={() => update({ font })}
          >
            {font}
          </button>
        ))}
        <button
          aria-pressed={!!value.glass}
          onClick={() => update({ glass: !value.glass })}
        >
          Glass
        </button>
        <button
          aria-pressed={value.animations !== false}
          onClick={() => update({ animations: value.animations === false })}
        >
          Motion
        </button>
        <button onClick={() => preview(undefined)}>Reset preview</button>
      </div>
      <Code title="Export appearance" value={{ appearance: value }} />
    </>
  );
}
