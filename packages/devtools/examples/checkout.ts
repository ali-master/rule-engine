import { RuleEngine, Operators as O } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
export const policies: { id: string; name: string; rule: RuleType }[] = [
  {
    id: "delivery",
    name: "Free shipping",
    rule: {
      conditions: {
        and: [
          { field: "local", operator: O.Equals, value: true },
          {
            or: [
              { field: "total", operator: O.GreaterThanOrEquals, value: 100 },
              { field: "member", operator: O.Equals, value: true },
            ],
          },
        ],
        result: { value: true },
      },
      default: { value: false },
    },
  },
  {
    id: "discount",
    name: "Member discount",
    rule: {
      conditions: {
        and: [
          { field: "member", operator: O.Equals, value: true },
          { field: "total", operator: O.GreaterThanOrEquals, value: 75 },
        ],
        result: { value: 0.15 },
      },
      default: { value: 0 },
    },
  },
  {
    id: "protection",
    name: "Parcel protection",
    rule: {
      conditions: {
        or: [
          { field: "total", operator: O.GreaterThanOrEquals, value: 180 },
          { field: "local", operator: O.Equals, value: false },
        ],
        result: { value: true },
      },
      default: { value: false },
    },
  },
];

export async function quoteOrder(order: {
  total: number;
  local: boolean;
  member: boolean;
}) {
  const [free, discount, insured] = await Promise.all(
    policies.map(({ rule }) => RuleEngine.evaluate(rule, { ...order })),
  );
  return {
    shipping: free.isPassed ? 0 : 12,
    discount: discount.isPassed ? Number(discount.value) : 0,
    protectedParcel: insured.isPassed,
  };
}
