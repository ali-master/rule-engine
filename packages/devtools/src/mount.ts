import type { Appearance } from "./settings";
import { createRecorder } from "./runtime";
import type { RecordingOptions, Recorder } from "./runtime";

export interface DevtoolsConfig extends RecordingOptions {
  appearance?: Appearance;
  tabs?: Record<string, boolean>;
  performance?: { slowThreshold?: number; highlightSlowRules?: boolean };
  shortcuts?: { toggle?: string; search?: string; pause?: string };
  locale?: { dir?: "ltr" | "rtl"; messages?: Record<string, string> };
  openEditor?: (source: string) => void;
  target?: HTMLElement;
  dock?: {
    position?: "bottom-center" | "bottom-left" | "bottom-right";
    offset?: number;
    draggable?: boolean;
    autoHide?: boolean;
    showBadge?: boolean;
    showActivity?: boolean;
    showMetrics?: boolean;
  };
  panel?: {
    mode?:
      | "floating"
      | "overlay"
      | "push"
      | "sidebar"
      | "fullscreen"
      | "popup"
      | "embedded"
      | "standalone"
      | "headless";
    height?: string;
    defaultTab?: string;
    open?: boolean;
    resizable?: boolean;
    rememberLayout?: boolean;
  };
}
export const defineDevtoolsConfig = (options: DevtoolsConfig) => options;
const mounts = new WeakMap<HTMLElement, () => void>();
export function createDevtools(options: DevtoolsConfig = {}) {
  const recorder = createRecorder(options);
  const target =
    options.target ??
    (typeof document !== "undefined" ? document.body : undefined);
  let unmount: (() => void) | undefined;
  let stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    unmount?.();
    recorder.destroy();
    if (target && mounts.get(target) === cleanup) mounts.delete(target);
  };
  const show =
    target && options.enabled !== false && options.panel?.mode !== "headless";
  if (show) {
    mounts.get(target)?.();
    mounts.set(target, cleanup);
  }
  const ready = show
    ? import("./Dock").then(({ mount }) => {
        if (!stopped) unmount = mount(target, recorder, options);
      })
    : Promise.resolve();
  return { ...recorder, ready, destroy: cleanup };
}
export interface DockProps {
  recorder: Recorder;
  options: DevtoolsConfig;
}
