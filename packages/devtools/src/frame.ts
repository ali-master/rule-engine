import { createPluginFromDevframe } from "@vitejs/devtools-kit/node";
import { ruleDevframe } from "./devframe";
import { ruleDevtools } from "./vite";
import type { ViteOptions } from "./vite";
export function ruleFrame(options: ViteOptions = {}) {
  return [
    ruleDevtools({ ...options, frame: true }),
    { ...createPluginFromDevframe(ruleDevframe), apply: "serve" as const },
  ];
}
