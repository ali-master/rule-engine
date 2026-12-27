import { collaboration } from "./team";
import { historyPlugin } from "./history";
import { budgetPlugin } from "./budgets";
import { flashPlugin } from "./flash";
import { watches } from "./watch";
import type { AssistantRequest } from "./Assistant";
import { extensions, alerts } from "./plugins";
import type { Extensions, DevtoolsPlugin } from "./plugins";
import type { Appearance } from "./settings";
import { createRecorder } from "./runtime";
import type { RecordingOptions, Recorder } from "./runtime";
export { renderAdapter } from "./activity";
export { traceChange } from "./activity";
export type { AssistantRequest } from "./Assistant";

export interface DevtoolsConfig extends RecordingOptions {
  collaboration?: import("./team").Collaboration;
  marketplace?: import("./studio/Market").Listing[];
  remotes?: import("./studio/Hub").Endpoint[];
  inspector?: {
    xray?: boolean;
    bindings?: { id: string; component: string; visibleWhen?: boolean }[];
    componentMapping?: boolean;
    executionFlash?: boolean;
  };
  history?: import("./history").HistoryOptions;
  workspace?: {
    splitView?: boolean;
    preset?: import("./workspace").Preset;
    rememberLayout?: boolean;
  };
  factDependencies?: Record<string, string[]>;
  linkedTests?: Record<string, string[]>;
  assistant?: (request: AssistantRequest) => Promise<unknown>;
  watches?: import("@usex/rule-engine").Constraint[];
  plugins?: DevtoolsPlugin[];
  alerts?: Parameters<typeof alerts>[0];
  appearance?: Appearance;
  tabs?: Record<string, boolean>;
  performance?: {
    budgets?: import("./budgets").Budgets;
    slowThreshold?: number;
    highlightSlowRules?: boolean;
  };
  shortcuts?: {
    previousTab?: string;
    nextTab?: string;
    previousRun?: string;
    nextRun?: string;
    actions?: Record<string, string>;
    toggle?: string;
    search?: string;
    pause?: string;
  };
  locale?: { dir?: "ltr" | "rtl"; messages?: Record<string, string> };
  sourceMaps?: Record<
    string,
    import("@jridgewell/trace-mapping").SourceMapInput
  >;
  ide?: { root: string };
  openEditor?: (source: string) => void;
  target?: HTMLElement;
  dock?: {
    widgets?: import("./Widgets").Widget[];
    watchedIds?: string[];
    variant?: "classic" | "dynamic-island";
    adaptive?: boolean;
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
  let sdk: Extensions;
  try {
    sdk = extensions(
      recorder,
      options.enabled === false
        ? []
        : [
            watches(options.watches),
            ...(options.collaboration
              ? [collaboration(options.collaboration)]
              : []),
            ...(options.history ? [historyPlugin(options.history)] : []),
            ...(options.performance?.budgets
              ? [budgetPlugin(options.performance.budgets)]
              : []),
            ...(options.inspector?.executionFlash ? [flashPlugin] : []),
            ...(options.plugins ?? []),
            ...(options.alerts ? [alerts(options.alerts)] : []),
          ],
    );
  } catch (e) {
    recorder.destroy();
    throw e;
  }
  const target =
    options.target ??
    (typeof document !== "undefined" ? document.body : undefined);
  let unmount: (() => void) | undefined;
  let stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    unmount?.();
    sdk.destroy();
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
        if (!stopped) unmount = mount(target, recorder, options, sdk);
      })
    : Promise.resolve();
  return {
    ...recorder,
    open: sdk.open,
    notify: sdk.notify,
    ready,
    destroy: cleanup,
  };
}
export interface DockProps {
  sdk: Extensions;
  recorder: Recorder;
  options: DevtoolsConfig;
}
export { tracedFetch } from "./network";
export { telemetryPlugin } from "./otel";
export { bindComponent, bindRule } from "./picker";
export * from "./plugins";
