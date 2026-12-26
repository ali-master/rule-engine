import { vi, it, expect } from "vitest";
import { trace, metrics } from "@opentelemetry/api";
import { extensions } from "../src/plugins";
import { createRecorder } from "../src/runtime";
import { telemetryPlugin } from "../src/otel";
import { run } from "./fixture";
it("emits bounded labels and a timed span without error text", () => {
  const tracer = trace.getTracer("test");
  const meter = metrics.getMeter("test");
  const start = vi.spyOn(tracer, "startSpan");
  const hist = vi.spyOn(meter, "createHistogram");
  const r = createRecorder();
  const sdk = extensions(r, [telemetryPlugin({ tracer, meter })]);
  r.append([{ ...run, error: "private" }]);
  expect(start.mock.calls[0][1]).toMatchObject({
    startTime: 100,
    attributes: { "rule.outcome": "error" },
  });
  expect(JSON.stringify(start.mock.calls)).not.toContain("private");
  expect(hist).toHaveBeenCalledWith("rule.duration", { unit: "ms" });
  sdk.destroy();
  r.destroy();
  vi.restoreAllMocks();
});
