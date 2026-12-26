import { it, expect } from "vitest";
import { rm, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "../src";
it("authenticates and version-checks policy changes before evaluation", async () => {
  const root = await mkdtemp(join(tmpdir(), "rule-http-"));
  try {
    const app = createServer(root, "test");
    const path = "/rules/order";
    const headers = {
      authorization: "Bearer test",
      "content-type": "application/json",
    };
    const post = (url: string, data: unknown) =>
      app.request(url, { method: "POST", headers, body: JSON.stringify(data) });
    const body = {
      expected: 0,
      rule: {
        conditions: { and: [{ field: "x", operator: "equals", value: 1 }] },
      },
    };
    expect((await app.request(path)).status).toBe(401);
    expect((await post(path, {})).status).toBe(400);
    expect((await post(path, body)).status).toBe(201);
    expect((await post(path, body)).status).toBe(409);
    expect(await (await app.request(path, { headers })).json()).toEqual([1]);
    expect(
      await (await post(`${path}/1/evaluate`, { x: 1 })).json(),
    ).toMatchObject({ isPassed: true });
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
