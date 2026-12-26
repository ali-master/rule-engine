import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { bearerAuth } from "hono/bearer-auth";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { RuleVersions } from "@usex/rule-engine-versions";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
export function createServer(root: string, token: string): Hono {
  if (!token.trim() || !root.trim())
    throw new Error("Provide a storage directory and token");
  const app = new Hono();
  const store = new RuleVersions(root);
  const id = z.string().regex(/^[\w-]{1,100}$/);
  const version = z.coerce.number().int().positive();
  app.use("*", bearerAuth({ token }));
  app.use("*", bodyLimit({ maxSize: 1024 * 1024 }));
  app.get("/rules/:id", async (c) =>
    c.json(await store.history(id.parse(c.req.param("id")))),
  );
  app.get("/rules/:id/:version", async (c) =>
    c.json(
      await store.read(
        id.parse(c.req.param("id")),
        version.parse(c.req.param("version")),
      ),
    ),
  );
  app.post("/rules/:id", async (c) => {
    const { rule, expected } = z
      .object({
        expected: z.number().int().nonnegative(),
        rule: z.custom<RuleType>(
          (r) =>
            !!r &&
            typeof r === "object" &&
            RuleEngine.validate(r as RuleType).isValid,
        ),
      })
      .parse(await c.req.json());
    return c.json(
      {
        version: await store.save(
          id.parse(c.req.param("id")),
          rule,
          expected,
          "api",
        ),
      },
      201,
    );
  });
  app.post("/rules/:id/:version/evaluate", async (c) => {
    const input = z.record(z.string(), z.unknown()).parse(await c.req.json());
    const rule = await store.read(
      id.parse(c.req.param("id")),
      version.parse(c.req.param("version")),
    );
    return c.json(await RuleEngine.getInstance().evaluate(rule, input));
  });
  app.onError((error, c) => {
    if (error instanceof HTTPException) return error.getResponse();
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      return c.json({ error: "Invalid request" }, 400);
    if (error.message === "Version conflict")
      return c.json({ error: error.message }, 409);
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return c.json({ error: "Unknown version" }, 404);
    return c.json({ error: "Operation failed" }, 500);
  });
  return app;
}
