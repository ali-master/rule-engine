import { describe, expect, it } from "vitest";
import { Operators, RuleEngine, isNumericOperator } from "@root";
import type { Constraint, OperatorsType } from "@root";

const check = async (
  operator: OperatorsType,
  fieldValue: unknown,
  value?: Constraint["value"],
) =>
  RuleEngine.checkIsPassed(
    {
      conditions: {
        and: [
          {
            field: "f",
            operator,
            ...(value !== undefined ? { value } : {}),
          },
        ],
      },
    },
    { f: fieldValue },
  );

describe("operator edge cases", () => {
  describe("like", () => {
    it("treats regex metacharacters as literal characters", async () => {
      expect(await check(Operators.Like, "axb", "a.b")).toBe(false);
      expect(await check(Operators.Like, "a.b", "a.b")).toBe(true);
      expect(await check(Operators.Like, "a+b", "a+b")).toBe(true);
      expect(await check(Operators.Like, "price (usd)", "price (usd)")).toBe(
        true,
      );
      expect(await check(Operators.Like, "a[b", "a[b")).toBe(true);
    });

    it("uses % and _ as the only wildcards", async () => {
      expect(await check(Operators.Like, "john@gmail.com", "%@gmail.com")).toBe(
        true,
      );
      expect(await check(Operators.Like, "john@gmail.com", "*@gmail.com")).toBe(
        false,
      );
      expect(await check(Operators.Like, "abc_def", "abc_de_")).toBe(true);
    });
  });

  describe("property checks with value: false", () => {
    it("inverts requiresValue:false operators", async () => {
      expect(await check(Operators.NullOrUndefined, null, false)).toBe(false);
      expect(await check(Operators.NullOrUndefined, "present", false)).toBe(
        true,
      );
      expect(await check(Operators.Email, "john@gmail.com", false)).toBe(false);
      expect(await check(Operators.Email, "not-an-email", false)).toBe(true);
      expect(await check(Operators.Integer, 5.5, false)).toBe(true);
      expect(await check(Operators.Integer, 5, false)).toBe(false);
    });

    it("keeps the normal check for value: true and omitted values", async () => {
      expect(await check(Operators.NullOrUndefined, null)).toBe(true);
      expect(await check(Operators.Email, "john@gmail.com", true)).toBe(true);
      expect(await check(Operators.Integer, 5, true)).toBe(true);
    });
  });

  describe("numeric", () => {
    it("rejects empty and whitespace-only strings", async () => {
      expect(await check(Operators.Numeric, "")).toBe(false);
      expect(await check(Operators.Numeric, "   ")).toBe(false);
      expect(await check(Operators.Numeric, "123")).toBe(true);
      expect(await check(Operators.Numeric, " 123 ")).toBe(true);
      expect(await check(Operators.NotNumeric, "")).toBe(true);
    });

    it("rejects empty and whitespace-only strings in the exported helper", () => {
      expect(isNumericOperator("")).toBe(false);
      expect(isNumericOperator("   ")).toBe(false);
      expect(isNumericOperator("123")).toBe(true);
    });
  });
});
