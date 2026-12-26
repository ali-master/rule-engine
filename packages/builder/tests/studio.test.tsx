// @vitest-environment happy-dom
import React from "react";
import { screen, render, fireEvent, cleanup } from "@testing-library/react";
import { vi, it, expect, beforeEach, afterEach } from "vitest";
import { Operators } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { RuleBuilder } from "../src/components/rule-builder";
import {
  useUnifiedRuleStore,
  createRuleStore,
} from "../src/stores/unified-rule-store";
import type { RuleBuilderProps } from "../src/types";

const rule: RuleType = {
  conditions: {
    and: [{ field: "age", operator: Operators.GreaterThan, value: 18 }],
    result: { value: "Eligible" },
  },
  default: { value: "Under age" },
};
function mount(props: RuleBuilderProps = {}) {
  return render(
    <RuleBuilder
      fields={[
        { name: "age", label: "Age", type: "number" },
        { name: "active", label: "Active", type: "boolean" },
      ]}
      testCases={[
        { name: "Adult", input: { age: 20 } },
        { name: "Child", input: { age: 13 } },
      ]}
      {...props}
    />,
  );
}
const current = () => useUnifiedRuleStore.getState().rule;
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
function change(name: string, value: string) {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
}
beforeEach(() => {
  useUnifiedRuleStore.getState().resetRule(rule);
});
afterEach(cleanup);

it("builds from a blank rule and preserves numeric values and history", () => {
  useUnifiedRuleStore.getState().resetRule({ conditions: {} });
  const onRuleChange = vi.fn();
  mount({ onRuleChange });
  change("Search fields", "age");
  expect(screen.queryByRole("button", { name: "Active" })).toBeNull();
  click("Age");
  change("Value", "42");
  expect(current().conditions).toEqual({
    and: [{ field: "age", operator: Operators.Equals, value: 42 }],
  });
  expect(onRuleChange).toHaveBeenLastCalledWith(current());
  click("Undo");
  expect((screen.getByLabelText("Value") as HTMLInputElement).value).toBe("0");
  click("Redo");
  expect((screen.getByLabelText("Value") as HTMLInputElement).value).toBe("42");
});
it("runs real cases, follows the executed condition and hides stale results", async () => {
  const { container } = mount();
  click("Run test");
  expect(await screen.findByText("Passed")).toBeTruthy();
  expect(screen.getByText('"Eligible"')).toBeTruthy();
  click("age");
  expect(
    container.querySelector(".rb-focused")?.getAttribute("data-path"),
  ).toBe("$.conditions.and[0]");
  change("Test case", "1");
  expect(screen.queryByText("Passed")).toBeNull();
  click("Run test");
  expect(await screen.findByText("Fallback")).toBeTruthy();
  expect(screen.getByText('"Under age"')).toBeTruthy();
  change("Value", "10");
  expect(screen.queryByText("Fallback")).toBeNull();
  change("Input JSON", "[]");
  click("Run test");
  expect(await screen.findByText("Expected a single JSON object")).toBeTruthy();
});
it("validates imports before applying JSON and allows undo", () => {
  mount();
  click("JSON");
  for (const invalid of ["{", "[]", '{"conditions":null}', "{}"]) {
    change("Rule JSON", invalid);
    click("Apply JSON");
    expect(screen.getByRole("alert").textContent).toBeTruthy();
    expect(current()).toEqual(rule);
  }
  const updated = { ...rule, default: { value: 0 } };
  change("Rule JSON", JSON.stringify(updated));
  click("Apply JSON");
  expect(current()).toEqual(updated);
  click("Undo");
  expect(current()).toEqual(rule);
});
it("keeps a JSON draft across tabs without overwriting newer edits", () => {
  mount();
  click("JSON");
  const draft = JSON.stringify({ ...rule, default: { value: "Changed" } });
  change("Rule JSON", draft);
  click("Builder");
  fireEvent.click(screen.getByRole("radio", { name: "any" }));
  click("JSON");
  expect(
    (screen.getByLabelText("Rule JSON") as HTMLTextAreaElement).value,
  ).toBe(draft);
  click("Apply JSON");
  expect(screen.getByRole("alert").textContent).toContain("rule changed");
  expect(current().conditions).toHaveProperty("or");
  click("Reset");
  expect(
    JSON.parse(
      (screen.getByLabelText("Rule JSON") as HTMLTextAreaElement).value,
    ),
  ).toEqual(current());
});
it("edits nested groups and branch results without mutating the incoming rule", () => {
  mount();
  click("Add group");
  expect(screen.getAllByLabelText("Group operator")).toHaveLength(2);
  change("Else", "Denied");
  expect(current().default?.value).toBe("Denied");
  expect(rule.default?.value).toBe("Under age");
  click("Undo");
  click("Undo");
  expect(current()).toEqual(rule);
});
it("honors read-only, embedded and dark settings", () => {
  const { container } = mount({
    readOnly: true,
    showViewer: false,
    showImportExport: false,
    defaultTheme: "dark",
  });
  expect(container.querySelector(".rb-night")).toBeTruthy();
  for (const name of [
    "Run test",
    "Add condition",
    "Export",
    "Undo",
    "Rule templates",
  ])
    expect(screen.queryByRole("button", { name })).toBeNull();
  expect((screen.getByLabelText("Value") as HTMLInputElement).disabled).toBe(
    true,
  );
  click("JSON");
  expect(
    (screen.getByLabelText("Rule JSON") as HTMLTextAreaElement).readOnly,
  ).toBe(true);
  expect(screen.queryByText("Apply JSON")).toBeNull();
});

it("identifies the winning route and locates its step", async () => {
  const condition = {
    and: [{ field: "age", operator: Operators.Equals, value: 20 }],
    result: { value: "Second" },
  };
  useUnifiedRuleStore.getState().resetRule({
    conditions: [
      { ...condition, and: [{ ...condition.and[0], value: 19 }] },
      condition,
    ],
  });
  const { container } = mount();
  click("Run test");
  expect(await screen.findByText('"Second"')).toBeTruthy();
  const routes = container.querySelectorAll(".rb-route");
  expect(routes[0].querySelector(".matched")).toBeNull();
  expect(routes[1].querySelector(".matched")).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "age" })[1]);
  expect(
    container.querySelector(".rb-focused")?.getAttribute("data-path"),
  ).toBe("$.conditions[1].and[0]");
});
it("drops a typed field into the intended nested group", () => {
  const { container } = mount();
  click("Add group");
  const dataTransfer = new DataTransfer();
  fireEvent.dragStart(screen.getByRole("button", { name: "Active" }), {
    dataTransfer,
  });
  fireEvent.drop(container.querySelector(".nested")!, { dataTransfer });
  expect(current().conditions).toMatchObject({
    and: [
      { field: "age" },
      { or: [{ field: "age" }, { field: "active", value: true }] },
    ],
  });
});

it("keeps typed field choices and literal enum values through picker changes", () => {
  mount({
    fields: [
      { name: "age", type: "number" },
      {
        name: "tier",
        type: "string",
        values: [
          { label: "Gold", value: "G" },
          { label: "Silver", value: "S" },
        ],
      },
    ],
  });
  change("Field", "tier");
  change("Value", "1");
  expect(current().conditions).toMatchObject({
    and: [{ field: "tier", value: "S" }],
  });
  change("Field", "age");
  expect(current().conditions).toMatchObject({
    and: [{ field: "age", value: 0 }],
  });
});

it("toggles real boolean checks and implicit outcomes without coercing them to strings", () => {
  useUnifiedRuleStore.getState().resetRule({
    conditions: {
      and: [{ field: "active", operator: Operators.Equals, value: true }],
    },
  });
  mount();
  const check = screen.getByRole("checkbox", {
    name: "Value",
  }) as HTMLInputElement;
  expect(check.checked).toBe(true);
  fireEvent.click(check);
  expect(current().conditions).toMatchObject({
    and: [{ field: "active", value: false }],
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Else" }));
  expect(current().default?.value).toBe(true);
  click("Undo");
  expect(current().default).toBeUndefined();
});
it("keeps configured boolean labels and disables read-only outcome checkboxes", () => {
  useUnifiedRuleStore.getState().resetRule({
    conditions: {
      and: [{ field: "active", operator: Operators.Equals, value: false }],
    },
  });
  mount({
    readOnly: true,
    fields: [
      {
        name: "active",
        type: "boolean",
        values: [
          { value: false, label: "Offline" },
          { value: true, label: "Online" },
        ],
      },
    ],
  });
  expect(screen.getByRole("option", { name: "Offline" })).toBeTruthy();
  expect(
    (screen.getByRole("checkbox", { name: "Then" }) as HTMLInputElement)
      .disabled,
  ).toBe(true);
});

it("isolates nested radio groups and preserves checks when changing the outer logic", () => {
  mount();
  click("Add group");
  const [outer, inner] = screen.getAllByRole("radio", {
    name: "none",
  }) as HTMLInputElement[];
  expect(outer.name).not.toBe(inner.name);
  fireEvent.click(inner);
  fireEvent.click(outer);
  expect(current().conditions).toMatchObject({
    none: [{ field: "age" }, { none: [{ field: "age" }] }],
  });
  click("Undo");
  expect(current().conditions).toMatchObject({
    and: [{ field: "age" }, { none: [{ field: "age" }] }],
  });
});
it("keeps embedded drafts and history local", () => {
  const store = createRuleStore();
  const before = useUnifiedRuleStore.getState();
  store.getState().resetRule(rule);
  const change = vi.fn();
  mount({ store, onRuleChange: change });
  expect(change).toHaveBeenCalledWith(rule);
  expect(useUnifiedRuleStore.getState()).toBe(before);
});
