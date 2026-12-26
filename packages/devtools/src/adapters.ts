import { createDevtools } from "./mount";
import type { DevtoolsConfig } from "./mount";

export function installDevtools(config: DevtoolsConfig = {}) {
  if (typeof document === "undefined" || config.enabled === false)
    return () => {};
  const tools = createDevtools(config);
  return tools.destroy;
}
export function vueDevtools(config?: DevtoolsConfig) {
  return {
    install(app: { onUnmount: (cleanup: () => void) => void }) {
      app.onUnmount(installDevtools(config));
    },
  };
}
export function nuxtDevtools(config?: DevtoolsConfig) {
  return (app: {
    vueApp: Parameters<ReturnType<typeof vueDevtools>["install"]>[0];
  }) => vueDevtools(config).install(app.vueApp);
}
export function svelteDevtools(target: HTMLElement, config?: DevtoolsConfig) {
  return { destroy: installDevtools({ ...config, target }) };
}
export function angularDevtools(
  scope: { onDestroy: (cleanup: () => void) => void },
  config?: DevtoolsConfig,
) {
  return () => scope.onDestroy(installDevtools(config));
}
