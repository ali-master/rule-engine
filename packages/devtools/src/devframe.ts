import { defineDevframe } from "devframe";
import { fileURLToPath } from "node:url";
export const ruleDevframe = defineDevframe({
  id: "usex-rules",
  name: "Rule DevTools",
  version: "0.0.1",
  packageName: "@usex/rule-engine-devtools",
  description: "Inspect live rules, coverage and execution history",
  homepage: "https://github.com/ali-master/rule-engine",
  clientAssets: fileURLToPath(new URL("./frame-ui/", import.meta.url)),
  setup() {},
});
export default ruleDevframe;
