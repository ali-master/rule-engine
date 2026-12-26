import { sql, mongo } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";

const x = { field: "age", operator: Operators.GreaterThan, value: 18 };
const y = { field: "name", operator: Operators.Equals, value: "O'Brien" };
const rule = { conditions: { and: [x, { none: [y] }] } };
it("parameterizes literals and rejects unsafe identifiers", () => {
  expect(sql(rule)).toEqual({
    text: '("age" > $1 AND NOT ("name" = $2))',
    values: [18, y.value],
  });
  expect(() =>
    sql({ conditions: { and: [{ ...x, field: "x;DROP" }] } }),
  ).toThrow();
  expect(() =>
    sql({ conditions: { and: [{ ...y, value: "$.name" }] } }),
  ).toThrow();
});
it("renders Mongo NOR and a match pipeline", () => {
  const { filter, pipeline } = mongo(rule);
  expect(filter).toEqual({
    $and: [{ age: { $gt: 18 } }, { $nor: [{ name: { $eq: y.value } }] }],
  });
  expect(pipeline).toEqual([{ $match: filter }]);
});
