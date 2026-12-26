import { it, expect } from "vitest";
import { correlate } from "../src/studio/Distributed";
import { readSession, exportSession } from "../src/session";
import { run } from "./fixture";
it("preserves correlations across services", () => {
  const r = { ...run, correlationId: "trace-1" };
  const rows = readSession(
    exportSession([r, { ...r, at: 1, environment: "server" }]),
  );
  expect(correlate(rows).get("trace-1")?.[0].environment).toBe("server");
});
