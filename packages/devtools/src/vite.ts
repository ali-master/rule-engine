import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

export interface ViteOptions {
  configFile?: string | false;
  rules?: string[];
}
export function ruleDevtools({
  configFile = "rule-engine.config.ts",
  rules = [],
}: ViteOptions = {}): Plugin {
  const entry = "/@usex-rule-devtools.js";
  let config = "";
  let base = "/";
  let moduleId = "";
  return {
    name: "usex:rule-devtools",
    apply: "serve",
    config() {
      return { resolve: { dedupe: ["@usex/rule-engine"] } };
    },
    configResolved(c) {
      base = c.base;
      moduleId = resolve(c.root, "__usex_devtools__.ts");
      if (configFile && existsSync(resolve(c.root, configFile)))
        config = `/${configFile.replace(/^\.\//, "")}`;
    },
    transformIndexHtml() {
      return [
        {
          tag: "script",
          attrs: { type: "module", src: base + entry.slice(1) },
          injectTo: "head-prepend",
        },
      ];
    },
    resolveId(id) {
      if (id === entry) return moduleId;
    },
    load(id) {
      if (id !== moduleId) return;
      return [
        'import {createDevtools} from "@usex/rule-engine-devtools/mount";',
        config
          ? `import config from ${JSON.stringify(config)};`
          : "const config={};",
        "const tools=createDevtools(config);",
        rules.length
          ? `const rules=import.meta.glob(${JSON.stringify(
              rules,
            )},{eager:true,import:"default"});for(const [id,rule] of Object.entries(rules))tools.register(rule,{id,source:id,group:"Files"})`
          : "",
        "if(import.meta.hot)import.meta.hot.dispose(()=>tools.destroy());",
      ].join("\n");
    },
  };
}
export default ruleDevtools;
