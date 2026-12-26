import {
  typeorm,
  sql,
  pushdown,
  prisma,
  mongo,
  graphql,
  elastic,
  drizzle,
} from "../src";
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
it("requires a matching Elasticsearch should clause", () => {
  expect(elastic({ conditions: { or: [x, y] } })).toEqual({
    bool: {
      should: [{ range: { age: { gt: 18 } } }, { term: { name: y.value } }],
      minimum_should_match: 1,
    },
  });
  expect(elastic(rule)).toMatchObject({
    bool: {
      filter: [
        { range: { age: { gt: 18 } } },
        { bool: { must_not: [{ term: { name: y.value } }] } },
      ],
    },
  });
});
it("maps GraphQL field and operator names explicitly", () => {
  const schema = {
    fields: { age: "years", name: "name" },
    operators: { eq: "_eq", gt: "_gt" },
    and: "_and",
    or: "_or",
    not: "_not",
  };
  expect(graphql(rule, schema)).toEqual({
    _and: [
      { years: { _gt: 18 } },
      { _not: { _or: [{ name: { _eq: y.value } }] } },
    ],
  });
  expect(() => graphql(rule, { ...schema, fields: {} })).toThrow();
});
it("keeps unsupported branches for engine recheck without narrowing OR", async () => {
  const custom = { ...y, operator: Operators.StartsWith, value: "O" };
  const plan = pushdown({ conditions: { and: [x, custom] } }, ["age", "name"]);
  expect(plan.where?.values).toEqual([18]);
  expect((await plan.recheck({ age: 20, name: "B" })).isPassed).toBe(false);
  expect(
    pushdown({ conditions: { or: [x, custom] } }, ["age", "name"]).where,
  ).toBeNull();
  expect(pushdown(rule, ["age"]).where?.values).toEqual([18]);
});
