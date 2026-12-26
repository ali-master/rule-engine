import { vi, it, expect } from "vitest";
import { ruleDevtools } from "../src/vite";
import {
  vueDevtools,
  svelteDevtools,
  nuxtDevtools,
  angularDevtools,
} from "../src/adapters";
import { createServer } from "vite";
it("injects a dev-only entry with cleanup, files and a base path", async () => {
  const plugin = ruleDevtools({ configFile: false, rules: ["/test/*.json"] });
  expect(plugin.apply).toBe("serve");
  const server = await createServer({
    configFile: false,
    plugins: [plugin],
    base: "/shop/",
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    expect(
      await server.transformIndexHtml("/", "<html><head></head></html>"),
    ).toContain("/shop/@usex-rule-devtools.js");
    const result = await server.transformRequest("/@usex-rule-devtools.js");
    expect(result?.code).toContain("tools.destroy()");
    expect(result?.code).toContain("tools.register");
  } finally {
    await server.close();
  }
});
it("binds client lifetimes without framework dependencies", () => {
  const onUnmount = vi.fn();
  const app = { onUnmount };
  vueDevtools({ enabled: false }).install(app);
  nuxtDevtools({ enabled: false })({ vueApp: app });
  angularDevtools({ onDestroy: onUnmount }, { enabled: false })();
  expect(onUnmount).toHaveBeenCalledTimes(3);
  svelteDevtools(document.body, { enabled: false }).destroy();
});
