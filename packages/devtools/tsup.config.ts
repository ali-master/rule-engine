import { defineConfig } from "tsup";
import { createRequire } from "node:module";
const resolve = createRequire(import.meta.url).resolve;
export default defineConfig({
  noExternal: [/\/styles\?inline$/],
  esbuildPlugins: [
    {
      name: "inline-devtool-styles",
      setup(build) {
        build.onResolve(
          { filter: /^@usex\/.+\/styles\?inline$/ },
          ({ path }) => ({ path: resolve(path.split("?")[0]) }),
        );
      },
    },
  ],
});
