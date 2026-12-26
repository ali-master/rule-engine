import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Operators } from "@usex/rule-engine";
import { it, expect } from "vitest";
import { RuleDevtools } from "../src";
it("renders developer controls without evaluating a rule on mount", () => {
  const rule = {
    conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
  };
  const html = renderToStaticMarkup(
    createElement(RuleDevtools, { rule, input: {}, traces: [] }),
  );
  expect(html).toContain("Live debugger");
  expect(html).toContain("Coverage");
  expect(html).not.toContain("Last decision");
});
