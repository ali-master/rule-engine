import { it, expect } from "vitest";
import { terminal, localURL } from "../src/monitor-cli";
import { createDevtoolsServer } from "../src/server";
import { readSession, exportSession } from "../src/session";
import { run } from "./fixture";
it("filters summaries and strips terminal control sequences", () => {
  const data = exportSession([{ ...run, name: "\u001B[31mShip" }]);
  expect(terminal(data, "ship")).not.toContain("\u001B");
  expect(terminal(data, "absent")).toBe("");
  expect(() => localURL("https://example.org")).toThrow();
});
it("keeps live summaries current beyond the first server page", async () => {
  const origin = "http://127.0.0.1:4123";
  const token = "test-devtools-server-token";
  const server = createDevtoolsServer({ origin, token });
  try {
    server.recorder.append(
      Array.from({ length: 201 }, (_, i) => ({ ...run, at: run.at + i })),
    );
    const fetchRows = async (url: URL) =>
      readSession(
        await server
          .fetch(
            new Request(url, { headers: { authorization: `Bearer ${token}` } }),
          )
          .text(),
      );
    const regular = await fetchRows(new URL(origin));
    expect(regular.at(-1)?.key).toBe("200");
    const current = await fetchRows(localURL(origin));
    expect(current).toHaveLength(200);
    expect(current.at(-1)?.key).toBe("201");
  } finally {
    server.destroy();
  }
});
