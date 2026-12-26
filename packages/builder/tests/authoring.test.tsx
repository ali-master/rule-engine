import { RuleEngine, Operators } from "@usex/rule-engine";
import { it, expect } from "vitest";
import {
  schemaFields,
  ruleTemplate,
  ruleBlocks,
  previewPolicy,
  editChecks,
  autocomplete,
  advisePolicy,
} from "../src/utils/authoring";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ConstraintEditor } from "../src/components/ConstraintEditor";
import { encodeStateAsUpdate, Doc, applyUpdate } from "yjs";
import { sharedDrafts } from "../src/utils/shared-drafts";
import { BuilderLocale } from "../src/components/BuilderLocale";

const fields = schemaFields({
  properties: {
    account: {
      properties: {
        age: { type: "integer", title: "Age" },
        tier: { type: "string", enum: ["Gold", "Silver"] },
      },
    },
  },
});
it("derives nested field types and enum choices", () => {
  expect(fields[0]).toMatchObject({ name: "$.account.age", type: "number" });
  expect(fields[1].values?.[0].value).toBe("Gold");
  expect(() =>
    schemaFields({ properties: { "dot.name": { type: "string" } } }),
  ).toThrow();
});
it("suggests matching enum values and compatible operators", () => {
  expect(autocomplete(fields, "gold")[0].values).toEqual([
    { value: "Gold", label: "Gold" },
  ]);
  expect(
    autocomplete(fields, "greater-than").map((row) => row.field.type),
  ).toContain("number");
  expect(autocomplete(fields, "account.age")[0].field.label).toBe("Age");
});
it("creates independently editable templates", async () => {
  for (const key of ["discount", "access", "validation", "pricing"] as const) {
    const template = ruleTemplate(key);
    expect(RuleEngine.validate(template).isValid).toBe(true);
    expect(ruleTemplate(key).conditions).not.toBe(template.conditions);
  }
  expect(
    (
      await RuleEngine.getInstance().evaluate(ruleTemplate("pricing"), {
        quantity: 10,
      })
    ).value,
  ).toBe(8);
});
it("validates saved blocks and isolates inserted copies", () => {
  const data = new Map<string, string>();
  const blocks = ruleBlocks({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  });
  const block = {
    and: [{ field: "role", operator: Operators.Equals, value: "admin" }],
  };
  blocks.save("admins", block);
  blocks.load("admins")!.and!.pop();
  expect(blocks.load("admins")).toEqual(block);
  expect(() => blocks.save("invalid", {})).toThrow();
  blocks.remove("admins");
  expect(blocks.load("admins")).toBeNull();
});
it("applies nested bulk edits as one validated draft", async () => {
  const check = { field: "role", operator: Operators.Equals, value: "admin" };
  const source = { conditions: { and: [check, { or: [check] }] } };
  const changed = editChecks(source, (item) => ({ ...item, field: "tier" }));
  expect(
    (await RuleEngine.getInstance().evaluate(changed, { tier: "admin" }))
      .isPassed,
  ).toBe(true);
  expect(check.field).toBe("role");
  expect(() =>
    editChecks(source, () => {
      throw new Error("stop");
    }),
  ).toThrow("stop");
});
it("shows an author note without exposing it in a failure message", async () => {
  const check = {
    field: "role",
    operator: Operators.Equals,
    value: "admin",
    note: "Review quarterly",
  };
  expect(
    renderToStaticMarkup(
      <ConstraintEditor path="test" constraint={check} readOnly />,
    ),
  ).toContain("Review quarterly");
  expect(
    await RuleEngine.getInstance().evaluate(
      { conditions: { and: [check] } },
      { role: "user" },
    ),
  ).not.toHaveProperty("message", "Review quarterly");
});
it("preserves concurrent revisions and converges after explicit resolution", () => {
  const a = new Doc();
  const b = new Doc();
  const left = sharedDrafts(a, "shipping");
  const right = sharedDrafts(b, "shipping");
  const events: number[] = [];
  const stop = left.subscribe((rows) => events.push(rows.length));
  const base = left.publish(ruleTemplate("pricing"), []);
  applyUpdate(b, encodeStateAsUpdate(a));
  left.publish(ruleTemplate("discount"), [base]);
  right.publish(ruleTemplate("access"), [base]);
  applyUpdate(a, encodeStateAsUpdate(b));
  expect(left.read()).toHaveLength(2);
  stop();
  left.publish(
    ruleTemplate("validation"),
    left.read().map((r) => r.id),
  );
  applyUpdate(b, encodeStateAsUpdate(a));
  expect(right.read()).toEqual(left.read());
  expect(events).toEqual([0, 1, 1, 2]);
  a.destroy();
  b.destroy();
});
it("localizes editor fields and direction with English fallback", () => {
  const html = renderToStaticMarkup(
    <BuilderLocale lang="fa" dir="rtl" messages={{ Field: "فیلد" }}>
      <ConstraintEditor
        path="field"
        constraint={{ field: "x", operator: Operators.Equals, value: "1" }}
      />
    </BuilderLocale>,
  );
  expect(html).toContain('dir="rtl"');
  expect(html).toContain("فیلد");
  expect(html).toContain("Author note");
});
it("preserves route order, negative groups and falsy defaults in previews", () => {
  const text = previewPolicy({
    conditions: {
      none: [{ field: "x", operator: Operators.Equals, value: 0 }],
      result: { value: false },
    },
    default: { value: 0 },
  });
  expect(text).toContain("none of (x equals 0), select false.");
  expect(text).toContain("Otherwise use 0.");
});
it("recommends reuse without changing semantics", () => {
  const check = { field: "x", operator: Operators.Equals, value: "yes" };
  const report = advisePolicy({
    conditions: { and: [check, { or: [check] }] },
  });
  expect(report.maxDepth).toBe(2);
  expect(report.suggestions[0]).toContain("reusable");
});
