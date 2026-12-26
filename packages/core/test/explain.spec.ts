import { it, expect } from "vitest";
import { RuleEngine, Operators, explain } from "@root";
const check = { field: "token", operator: Operators.Equals, value: "secret" };
const engine = RuleEngine.getInstance();
it("explains negative groups without exposing resolved values", async () => {
  const text = explain(
    await engine.trace(
      { conditions: { none: [check] } },
      { token: "sensitive" },
      { includeValues: true },
    ),
  );
  expect(text).toContain("check on token failed");
  expect(text).toContain("NONE passed. No check passed.");
  expect(text).toContain("first matching route");
  expect(text).not.toMatch(/sensitive|secret/);
});
it("explains fallback and omits skipped checks", async () => {
  const text = explain(
    await engine.trace(
      { conditions: { and: [check, { ...check, field: "hidden" }] } },
      { token: "other" },
    ),
  );
  expect(text).toContain("No route matched");
  expect(text).not.toContain("hidden");
});
