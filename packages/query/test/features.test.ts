import { typeorm, sql, prisma, mongo, drizzle } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";

import { text, pgTable, PgDialect, integer } from "drizzle-orm/pg-core";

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
it("maps Prisma groups and inequalities", () => {
  expect(prisma(rule)).toEqual({
    AND: [{ age: { gt: 18 } }, { NOT: [{ name: { equals: y.value } }] }],
  });
  expect(
    prisma({ conditions: { or: [{ ...y, operator: Operators.NotEquals }] } }),
  ).toEqual({ OR: [{ name: { not: y.value } }] });
});
it("builds bound Drizzle SQL from supplied columns", () => {
  const { age, name } = pgTable("users", { age: integer(), name: text() });
  expect(
    new PgDialect().sqlToQuery(drizzle(rule, { age, name })).params,
  ).toEqual([18, y.value]);
  expect(() => drizzle(rule, { age })).toThrow("Unknown");
});
it("appends TypeORM predicates without overwriting existing binds", () => {
  const qb = {
    escape: (s: string) => `"${s}"`,
    getParameters: () => ({ rule0: 0 }),
    andWhere: (s: string, v: unknown) => {
      expect(s).toContain('"u"."age" > :rule1');
      expect(v).toEqual({ rule1: 18, rule2: y.value });
    },
  };
  expect(typeorm(qb, "u", rule)).toBe(qb);
  expect(() => typeorm(qb, "bad alias", rule)).toThrow();
});
