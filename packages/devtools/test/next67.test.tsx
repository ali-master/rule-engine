import { it, expect } from "vitest";
import { createTenantInspector } from "../src/tenants";
import { run } from "./fixture";
it("scopes by trusted membership and rechecks allowlists", async () => {
  const policy = { limit: 1, rules: ["ship"] };
  const scopes = new Map([
    ["a", policy],
    ["b", policy],
  ]);
  const api = createTenantInspector(
    scopes,
    async (r) => r.headers.get("authorization") ?? undefined,
  );
  api.push("a", run);
  expect(api.push("b", { ...run, id: "other" })).toBe(false);
  const read = (id: string) =>
    api.handle(
      new Request("https://local/?tenant=a", {
        headers: { authorization: id },
      }),
    );
  expect(await (await read("b")).json()).toMatchObject({ rows: [] });
  expect((await read("c")).status).toBe(403);
  scopes.delete("a");
  expect((await read("a")).status).toBe(403);
});
