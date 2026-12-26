// @vitest-environment node
import { it, expect } from "vitest";
import { createDevtoolsServer } from "../src/server";
import { readSession } from "../src/session";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { randomUUID } from "node:crypto";
it("requires a loopback origin and authorization, and pages by instance and cursor", async () => {
  const token = randomUUID();
  const origin = "http://localhost:3000";
  expect(() =>
    createDevtoolsServer({ origin: "https://example.com", token }),
  ).toThrow();
  const server = createDevtoolsServer({ origin, token });
  try {
    const headers = { authorization: `Bearer ${token}` };
    expect(server.fetch(new Request(origin)).status).toBe(403);
    expect(
      server.GET(
        new Request(origin, {
          headers: { ...headers, origin: "https://example.com" },
        }),
      ).status,
    ).toBe(403);
    await RuleEngine.evaluate(
      {
        conditions: {
          and: [{ field: "x", operator: Operators.Equals, value: 1 }],
          result: { value: true },
        },
      },
      { x: 1, meta: "private" },
    );
    const res = server.hono({ req: { raw: new Request(origin, { headers }) } });
    const text = await res.text();
    expect(text).not.toContain("private");
    expect(readSession(text)[0].environment).toBe("server");
    const url = `${origin}/?after=1&instance=${res.headers.get("X-Rule-Instance")}`;
    expect(
      readSession(await server.GET(new Request(url, { headers })).text()),
    ).toEqual([]);
  } finally {
    server.destroy();
  }
});
