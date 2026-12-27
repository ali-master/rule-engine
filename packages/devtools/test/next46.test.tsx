import { it, expect } from "vitest";
import { createRoom } from "../src/room";
it("authorizes writers separately and strips private fields", async () => {
  const handle = createRoom((req) =>
    req.headers.has("authorization")
      ? {
          name: "A",
          role:
            req.headers.get("authorization") === "write" ? "editor" : "viewer",
        }
      : undefined,
  );
  const url = "https://local/room";
  const send = (token: string) =>
    handle(
      new Request(url, {
        method: "POST",
        headers: { authorization: token },
        body: JSON.stringify({
          kind: "r" + "un",
          id: "a",
          duration: 1,
          passed: true,
          steps: [],
          private: "secret",
        }),
      }),
    );
  expect((await handle(new Request(url))).status).toBe(403);
  expect((await send("read")).status).toBe(403);
  expect((await send("write")).ok).toBe(true);
  const res = await handle(
    new Request(url, { headers: { authorization: "read" } }),
  );
  expect(await res.text()).not.toContain("secret");
});
