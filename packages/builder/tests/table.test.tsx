import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { tableToRule, DecisionTable } from "../src/components/DecisionTable";
const columns = [
  { field: "vip", operator: Operators.Equals },
  { field: "total", operator: Operators.GreaterThan },
];
it("renders labels and compiles ordered rows including wildcards and falsy results", async () => {
  expect(
    renderToStaticMarkup(
      <DecisionTable columns={columns} onApply={() => {}} />,
    ),
  ).toContain("Row 1, vip");
  const rule = tableToRule(
    columns,
    [
      ["true", "10", "20"],
      ["", "0", "0"],
    ],
    "false",
  );
  expect(
    await RuleEngine.getInstance().evaluate(rule, [
      { vip: true, total: 12 },
      { vip: false, total: 12 },
      { vip: false, total: 0 },
    ]),
  ).toMatchObject([
    { value: 20 },
    { value: 0 },
    { isPassed: false, value: false },
  ]);
});
it("rejects incomplete or malformed rows with context", () => {
  for (const row of [
    ["", "", "1"],
    ["true", "0"],
    ["bad", "1", "1"],
  ])
    expect(() => tableToRule(columns, [row])).toThrow("row 1");
});
