import { defineConfig } from "tsup";
import { fileURLToPath } from "node:url";
const resolve = (id: string) => fileURLToPath(import.meta.resolve(id));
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
