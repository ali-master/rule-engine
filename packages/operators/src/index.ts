import {
  RuleEngine,
  registerCustomOperator,
  operatorRegistry,
  OperatorCategory,
} from "@usex/rule-engine";
import type { OperatorsType, OperatorFactory } from "@usex/rule-engine";
import { z } from "zod";

import { distance } from "@turf/distance";
const definitions = new Map<OperatorsType, OperatorFactory>();
function define<A, B>(
  name: string,
  description: string,
  input: z.ZodType<A>,
  parameter: z.ZodType<B>,
  test: (actual: A, expected: B) => boolean,
): OperatorsType {
  const key = name as OperatorsType;
  definitions.set(key, () => ({
    metadata: {
      name: key,
      description,
      displayName: name.replaceAll("-", " "),
      category: OperatorCategory.COMPARISON,
      acceptedFieldTypes: ["any"],
      expectedValueType: "any",
      requiresValue: !parameter.safeParse(undefined).success,
      example: description,
    },
    validate: () => ({ isValid: true }),
    evaluate: ({ fieldValue, constraintValue }) => {
      const actual = input.safeParse(fieldValue);
      const expected = parameter.safeParse(constraintValue);
      return (
        actual.success && expected.success && test(actual.data, expected.data)
      );
    },
  }));
  return key;
}
export function registerExtras() {
  RuleEngine.getInstance();
  for (const [name, factory] of definitions)
    if (!operatorRegistry.has(name)) registerCustomOperator(factory);
}
const point = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
export const withinRadius = define(
  "within-radius",
  "Compare [longitude, latitude] to a center point with an inclusive km radius.",
  point,
  z.object({ center: point, km: z.number().nonnegative() }),
  (p, v) => distance(p, v.center) <= v.km,
);
