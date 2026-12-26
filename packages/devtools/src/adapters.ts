import { createDevtools } from "./mount";
import type { DevtoolsConfig } from "./mount";
import { bindComponent } from "./picker";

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
export function markComponent(
  element: Element,
  ...args: Parameters<typeof bindComponent>
) {
  const old = Object.entries(bindComponent(...args)).map(([key, v]) => {
    const before = element.getAttribute(key);
    element.setAttribute(key, v);
    return { key, before };
  });
  return () => {
    for (const { key, before } of old)
      if (before === null) element.removeAttribute(key);
      else element.setAttribute(key, before);
  };
}
