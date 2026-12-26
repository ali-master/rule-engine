import { Operators } from "@root/enums";
import { operatorRegistry } from "@root/operators/registry";
import {
  NotEqualsOperator,
  LessThanOrEqualsOperator,
  LessThanOperator,
  GreaterThanOrEqualsOperator,
  GreaterThanOperator,
  EqualsOperator,
} from "@root/operators/implementations/comparison";
const comparable = new Map<string, Function>([
  [Operators.Equals, EqualsOperator],
  [Operators.NotEquals, NotEqualsOperator],
  [Operators.GreaterThan, GreaterThanOperator],
  [Operators.LessThan, LessThanOperator],
  [Operators.GreaterThanOrEquals, GreaterThanOrEqualsOperator],
  [Operators.LessThanOrEquals, LessThanOrEqualsOperator],
]);
export function isComparison(
  name: import("@root/types").Constraint["operator"],
) {
  const expected = comparable.get(name);
  return !!expected && operatorRegistry.get(name)?.constructor === expected;
}
