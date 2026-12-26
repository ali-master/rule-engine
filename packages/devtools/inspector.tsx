import "@fontsource-variable/inter/index.css";
import "@usex/rule-engine-visualizer/styles";
import "./src/styles.css";
import { createRoot } from "react-dom/client";
import { RuleEngine, Operators as O } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { RuleDevtools } from "./src";
const rule: RuleType = {
  conditions: {
    and: [
      { field: "$.user.verified", operator: O.Equals, value: true },
      { field: "$.user.country", operator: O.In, value: ["US", "CA", "GB"] },
      { field: "$.order.total", operator: O.GreaterThanOrEquals, value: 100 },
      { field: "$.order.currency", operator: O.Equals, value: "USD" },
      { field: "$.risk.score", operator: O.LessThan, value: 65 },
      {
        or: [
          { field: "$.user.tier", operator: O.Equals, value: "gold" },
          { field: "$.user.orders", operator: O.GreaterThan, value: 5 },
          { field: "$.user.referred", operator: O.Equals, value: true },
        ],
      },
      { field: "$.order.inStock", operator: O.Equals, value: true },
    ],
    result: { value: "priority", message: "Eligible for priority fulfillment" },
  },
  default: { value: "standard" },
};
const input = {
  user: {
    verified: true,
    country: "US",
    tier: "silver",
    orders: 12,
    referred: false,
  },
  order: { total: 248.5, currency: "USD", inStock: true },
  risk: { score: 24 },
};
async function render() {
  const engine = RuleEngine.getInstance();
  const traces = [];
  for (let i = 0; i < 32; i++) {
    const reject = [0, 5, 11, 14, 22, 25, 29].includes(i);
    const trace = await engine.trace(
      rule,
      {
        ...input,
        risk: { score: reject ? 83 : 24 },
        order: { ...input.order, total: i === 31 ? 248.5 : 125 + 7 * i },
      },
      { includeValues: true },
    );
    // Stable synthetic timings keep the demo readable on coarse browser clocks.
    const scale = i === 31 ? 1 : 0.68 + 0.65 * Math.sin(i * 3.47) ** 2;
    let time = 0;
    for (const [n, step] of trace.steps.entries()) {
      const ms =
        ([0.52, 0.79, 1.42, 0.67, 1.09, 0.49, 0.81, 1.33, 0.96, 6.83][n] ?? 0) *
        scale;
      step.durationMs = Number(
        (step.kind === "default"
          ? 0
          : step.path === "$.conditions"
            ? time + 0.05
            : ms
        ).toFixed(2),
      );
      if (step.kind === "constraint") time += step.durationMs;
    }
    traces.push(trace);
  }
  createRoot(document.getElementById("root")!).render(
    <RuleDevtools
      rule={rule}
      title="Order routing"
      input={input}
      traces={traces}
    />,
  );
}
void render();
