import { it, expect } from "vitest";
import { exposePanel } from "../src/browser";
import { createRecorder } from "../src/runtime";
import { run } from "./fixture";
it("only exposes summaries until teardown", () => {
  const r = createRecorder({ recording: { captureInputs: true } });
  r.append([run]);
  const stop = exposePanel(r, window);
  const rows = Reflect.get(window, "__USEX_DECISIONS__")();
  expect(rows[0]).toMatchObject({ checks: 1 });
  expect(rows[0]).not.toHaveProperty("input");
  stop();
  expect(Reflect.has(window, "__USEX_DECISIONS__")).toBe(false);
  r.destroy();
});
