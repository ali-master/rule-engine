import type { Pane } from "./studio/Desk";
export const presets = {
  debugging: ["Checks", "Replay", "Timeline"],
  performance: ["Performance", "Timeline"],
  testing: ["Coverage", "Draft"],
  authoring: ["Draft", "Checks"],
  monitoring: ["Timeline", "Performance", "Checks"],
  minimal: ["Checks"],
} satisfies Record<string, Pane[]>;
export type Preset = keyof typeof presets;
export function restore(
  preset: Preset,
  remember?: boolean,
): { list: Pane[]; split: number } {
  if (remember)
    try {
      const data = JSON.parse(
        localStorage.getItem(`usex.desk.${preset}`) ?? "null",
      );
      const valid = new Set<string>(Object.values(presets).flat());
      if (
        Array.isArray(data?.list) &&
        data.list.every((v: string) => valid.has(v)) &&
        new Set(data.list).size === data.list.length &&
        typeof data.split === "number" &&
        data.split >= 25 &&
        data.split <= 75
      )
        return data;
    } catch {
      /* private mode */
    }
  return { list: presets[preset], split: 50 };
}
