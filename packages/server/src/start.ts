import { serve } from "@hono/node-server";
import { createServer } from "./index";
const app = createServer(
  process.env.RULE_DIRECTORY ?? "",
  process.env.RULE_TOKEN ?? "",
);
serve({ fetch: app.fetch, port: 3099, hostname: "127.0.0.1" });
