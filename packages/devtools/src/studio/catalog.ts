import type { ComponentType } from "react";
import type { StudioProps } from "./ui";
import Why from "./Why";
import Fix from "./Fix";
import Reverse from "./Reverse";
export const catalog: {
  tab: string;
  title: string;
  component: ComponentType<StudioProps>;
}[] = [];
catalog.push({ title: "Why not?", tab: "Rules", component: Why });
catalog.push({ title: "Fix input", tab: "Playground", component: Fix });
catalog.push({
  title: "Reverse debugging",
  tab: "Debugger",
  component: Reverse,
});
