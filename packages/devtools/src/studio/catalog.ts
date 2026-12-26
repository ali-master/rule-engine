import type { ComponentType } from "react";
import type { StudioProps } from "./ui";
import Why from "./Why";
export const catalog: {
  tab: string;
  title: string;
  component: ComponentType<StudioProps>;
}[] = [];
catalog.push({ title: "Why not?", tab: "Rules", component: Why });
