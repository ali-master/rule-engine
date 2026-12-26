import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist-demo",
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules\/(react|react-dom|scheduler)\//,
            },
            { name: "graph", test: /node_modules\/@xyflow\// },
          ],
        },
      },
    },
  },
});
