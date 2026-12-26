import type { Tracer, Meter } from "@opentelemetry/api";
import { SpanStatusCode } from "@opentelemetry/api";
import type { DevtoolsPlugin } from "./plugins";
export function telemetryPlugin({
  tracer,
  meter,
}: {
  tracer: Tracer;
  meter?: Meter;
}): DevtoolsPlugin {
  return {
    id: "usex.otel",
    setup({ onRun }) {
      const count = meter?.createCounter("rule.executions");
      const duration = meter?.createHistogram("rule.duration", { unit: "ms" });
      onRun((r) => {
        const attributes = {
          "rule.mode": r.mode,
          "rule.outcome": r.error
            ? "error"
            : r.trace.result.isPassed
              ? "pass"
              : "fail",
          "rule.cache": r.cache,
        };
        const span = tracer.startSpan("rule.evaluate", {
          startTime: r.at,
          attributes: { ...attributes, "rule.id": r.id },
        });
        if (r.error) span.setStatus({ code: SpanStatusCode.ERROR });
        span.end(r.at + r.duration);
        count?.add(1, attributes);
        duration?.record(r.duration, attributes);
      });
    },
  };
}
