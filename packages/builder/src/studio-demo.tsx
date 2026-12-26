import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RuleEngine, Operators as O } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { RuleBuilder } from "./components/rule-builder";
import { useUnifiedRuleStore } from "./stores/unified-rule-store";
import type { FieldConfig } from "./types";
import "@fontsource-variable/inter/index.css";
import "./styles/globals.css";

const fields: FieldConfig[] = [
  { name: "$.order.total", type: "number", label: "Order total" },
  { name: "$.order.items", type: "number", label: "Item count" },
  {
    name: "$.order.currency",
    type: "string",
    label: "Currency",
    values: ["USD", "EUR", "GBP"].map((value) => ({ value, label: value })),
  },
  { name: "$.order.firstOrder", type: "boolean", label: "First order" },
  {
    name: "$.customer.tier",
    type: "string",
    label: "Membership",
    values: ["Gold", "Silver", "Bronze"].map((value) => ({
      value,
      label: value,
    })),
  },
  { name: "$.customer.verified", type: "boolean", label: "Verified" },
  { name: "$.customer.country", type: "string", label: "Country" },
  { name: "$.customer.points", type: "number", label: "Loyalty points" },
  { name: "$.shipping.method", type: "string", label: "Method" },
  { name: "$.shipping.express", type: "boolean", label: "Express" },
];
const rule: RuleType = {
  conditions: {
    and: [
      { field: "$.order.total", operator: O.GreaterThanOrEquals, value: 150 },
      { field: "$.customer.tier", operator: O.Equals, value: "Gold" },
      { field: "$.order.items", operator: O.GreaterThan, value: 2 },
      { field: "$.customer.verified", operator: O.Equals, value: true },
    ],
    result: { value: "20% discount" },
  },
  default: { value: "Standard price" },
};
const customer = { tier: "Gold", verified: true, country: "US", points: 1250 };
const order = { total: 249, items: 4, currency: "USD", firstOrder: false };
const shipping = { method: "Ground", express: false };
const cases = [
  { name: "Gold member", input: { order, customer, shipping } },
  {
    name: "Small order",
    input: { order: { ...order, total: 49, items: 1 }, customer, shipping },
  },
  {
    name: "Silver member",
    input: { order, customer: { ...customer, tier: "Silver" }, shipping },
  },
  {
    name: "Unverified member",
    input: { order, customer: { ...customer, verified: false }, shipping },
  },
  {
    name: "Template examples",
    input: {
      total: 249,
      quantity: 12,
      email: "alex@example.com",
      role: "admin",
    },
  },
];
async function start() {
  if (new URLSearchParams(location.search).get("view") === "overview") {
    await import("./demo");
    return;
  }
  useUnifiedRuleStore.getState().resetRule(rule);
  const trace = await RuleEngine.getInstance().trace(rule, cases[0].input);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <RuleBuilder
        title="VIP discount"
        className="rb-demo"
        fields={fields}
        testCases={cases}
        initialTrace={trace}
      />
    </StrictMode>,
  );
}
void start();
