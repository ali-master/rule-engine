import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi, it, expect } from "vitest";
import { RuleAssistant } from "../src/components/RuleAssistant";
it("does not send a policy or offer an unreviewed change on mount", () => {
  const ask = vi.fn();
  const html = renderToStaticMarkup(
    <RuleAssistant
      rule={{ conditions: { and: [] } }}
      ask={ask}
      onApply={vi.fn()}
    />,
  );
  expect(ask).not.toHaveBeenCalled();
  expect(html).not.toContain("Apply draft");
  expect(html).toContain("Ask assistant");
});
