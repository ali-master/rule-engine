<div align="center">
  <img src="../../assets/builder-logo.svg" alt="Rule Engine Builder Logo" width="120" />

  <h1>@usex/rule-engine-builder</h1>
  <p><strong>🎨 Visual Rule Constructor for React Applications</strong></p>

  <p>
    <a href="https://www.npmjs.com/package/@usex/rule-engine-builder"><img src="https://img.shields.io/npm/v/@usex/rule-engine-builder?style=flat-square" alt="npm version" /></a>
    <a href="https://github.com/ali-master/rule-engine/blob/master/LICENSE"><img src="https://img.shields.io/npm/l/@usex/rule-engine-builder?style=flat-square" alt="license" /></a>
    <a href="https://codecov.io/gh/ali-master/rule-engine"><img src="https://codecov.io/gh/ali-master/rule-engine/graph/badge.svg?token=UN5opqxNsi" alt="codecov" /></a>
    <a href="https://www.npmjs.com/package/@usex/rule-engine-builder"><img src="https://img.shields.io/npm/dm/@usex/rule-engine-builder?style=flat-square" alt="downloads" /></a>
    <a href="https://github.com/ali-master/rule-engine"><img src="https://img.shields.io/github/stars/ali-master/rule-engine?style=flat-square" alt="stars" /></a>
  </p>

  <p>
    <a href="#quick-start">Quick start</a> •
    <a href="#editing-a-rule">Editing a rule</a> •
    <a href="#testing-a-rule">Testing a rule</a> •
    <a href="./docs/components.md">Components</a>
  </p>
</div>

Build a rule on the canvas, edit the same rule as JSON and follow an execution back to the condition that determined the result. The editor runs in the browser.

## Quick start

```bash
bun add @usex/rule-engine-builder @usex/rule-engine react react-dom
```

Import the stylesheet once. For an existing rule, initialize the shared store when opening a document in the client. Skip the reset to use the current draft.

```tsx
import { Operators, type RuleType } from "@usex/rule-engine";
import {
  RuleBuilder,
  useUnifiedRuleStore,
  type RuleBuilderProps,
} from "@usex/rule-engine-builder";
import "@usex/rule-engine-builder/styles";

const shipping: RuleType = {
  conditions: {
    and: [
      {
        field: "$.order.total",
        operator: Operators.GreaterThanOrEquals,
        value: 100,
      },
    ],
    result: { value: "Free shipping" },
  },
  default: { value: "Standard shipping" },
};

const options: RuleBuilderProps = {
  title: "Shipping policy",
  fields: [{ name: "$.order.total", label: "Order total", type: "number" }],
  testCases: [
    { name: "At threshold", input: { order: { total: 100 } } },
    { name: "Below threshold", input: { order: { total: 99 } } },
  ],
};

// Call once in the client entry point, before rendering the editor.
useUnifiedRuleStore.getState().resetRule(shipping);

export function ShippingEditor() {
  return <RuleBuilder {...options} />;
}
```

All mounted instances share a rule and its history. Calling `resetRule` again clears that history. Keep it outside render and reserve it for opening another document. Use `onRuleChange` to observe the initial rule and subsequent edits. Changes can include incomplete drafts. Check `RuleEngine.validate(rule).isValid` before saving. Supply synthetic data for demos and avoid logging sensitive test inputs.

## Editing a rule

1. Search by label, field path, group or type. Click a field to append a check to the first route, or drag it to the target group. Choose **Custom field…** to type a path.
2. Select **all**, **any** or **none** for each group. Use **Add group** to nest logic. The handle moves checks within their group. The adjacent menu offers keyboard-accessible move, duplicate, message and remove actions.
3. Edit **Then** and **Else** directly. Their settings select a string, number, boolean or JSON value and an optional message. Use valid JSON for arrays and objects. An unfinished inline JSON value reverts on blur.
4. Add a route from the group menu for another alternative. The engine visits routes in order, returns the first matching result and uses the final fallback if all fail.
5. **Rule templates** replaces the current draft. Undo, redo and history apply to the shared rule. Test inputs and uncommitted JSON have their own reset controls.

### JSON and files

Use **JSON** to edit or import a rule. **Apply JSON** parses and validates it before adding a history entry. Switching tabs preserves your draft. If the canvas has changed since you began typing, copy any work you want to keep, then select **Reset** to load the latest version. **Export** downloads the applied rule as `rule.json`. Copy in the JSON tab copies the text currently in that editor.

## Testing a rule

Select a case or enter one JSON object. Choose **Run test** to evaluate the applied rule with the core engine. In the example above, a total of 100 earns free shipping and 99 takes the fallback. The bench shows the returned value, elapsed group time and the checks that ran. Short-circuit evaluation can skip later checks. Select a step to locate its condition on the canvas. Changing the rule or input hides results for other drafts.

## RuleBuilder props

| Prop                           | Behavior                                                                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`, `className`           | Document title and additional classes on the root section.                                                                                                    |
| `fields`, `operators`          | Field definitions and operator choices. Use `$.order.total` for nested data. Field values provide labeled choices. Operators must be supported by the engine. |
| `customValueInputs`            | Value components keyed by operator or field name. Operator keys take precedence.                                                                              |
| `testCases`                    | Named input objects. The first initializes the bench. Pass an empty array for an empty object without a selector.                                             |
| `initialTrace`                 | Optional execution trace for the initial rule and first case. Supply it only when both match.                                                                 |
| `defaultTheme`, `theme`        | Start in `light` or `dark`. Override the font family and palette with `theme`. The theme toggle stays local to the editor.                                    |
| `showViewer`, `viewerPosition` | Hide the test bench with `false`, or place it on the `right` or `bottom`. The JSON tab remains available.                                                     |
| `showImportExport`             | Set to `false` to hide file import and download. JSON remains accessible.                                                                                     |
| `readOnly`                     | Disable rule edits and history changes while keeping inspection and test inputs available. This controls the UI only.                                         |
| `onRuleChange`                 | Callback receiving the current rule. Pass a stable function when it updates parent state.                                                                     |

The editor responds to its container width. On smaller screens the field library and test bench open from the toolbar. Escape closes an open panel or exits expanded view. Use the plus and minus controls to zoom and the percentage to reset.

## Running the demo and checks

From the repository root, install the workspace and build core first.

```bash
bun install
cd packages/core && bun run build
cd ../builder
bun run dev
```

Open the URL printed by Vite. Try **Gold member** and **Silver member** to compare paths through the VIP discount rule. **Template examples** includes the top-level inputs used by the starter templates. Append `?view=overview` to visit the earlier component overview.

From `packages/builder`, run the package build before checking the public types.

```bash
bun run build
bun run test:types
bun run test:unit
bun run test:package
bun run lint
bun run build:demo
bun run preview:demo
```

The [interaction suite](./tests/studio.test.tsx) covers editing, history, traces, input errors, import validation, stale drafts and read-only embedding. [Component reference](./docs/components.md) covers the alternative editors and lower-level controls.

## 📄 License

MIT © [Ali Torki](https://github.com/ali-master)

---

<div align="center">

**Built with ❤️ for modern React applications**

[⭐ Star us on GitHub](https://github.com/ali-master/rule-engine) • [🐛 Report Issues](https://github.com/ali-master/rule-engine/issues) • [💬 Discussions](https://github.com/ali-master/rule-engine/discussions)

</div>

## Phase 5 — Decision table

```tsx
import { DecisionTable } from "@usex/rule-engine-builder";
import { Operators } from "@usex/rule-engine";

<DecisionTable
  columns={[{ field: "total", operator: Operators.GreaterThan }]}
  onApply={setRule}
/>;
```

Provide stable columns for value-taking operators. Remount with a new key when changing the schema. Enter JSON in each cell, including double quotes for strings. Add rows in priority order. Each nonblank comparison in a row must pass. Blank cells skip comparisons. Every row requires a comparison and a result. The optional default applies after all rows fail. Apply validates the structure and sends the rule to your callback. Invalid JSON leaves the draft editable.

For a headless conversion use `tableToRule(columns, [["100", "20"], ["50", "10"]], "0")`. The final cell is the result. A total of 100 earns 10. Run `bun run test:unit tests/table.test.tsx` here after building core.

## Phase 13C — Rule assistant

Render `<RuleAssistant rule={rule} ask={ask} onApply={setRule} />` next to the editor. Supply an immutable rule and an async ask(rule, question) callback to your authorized backend returning an answer string and optional draft in one object. Keep model credentials on the server. Each question uses the current rule. Read the proposed JSON before selecting Apply draft. New rule references invalidate old proposals. Test with `bun run test:unit tests/assistant.test.tsx`.

## Phase 18A — Schema-driven fields

Use `<TreeRuleBuilder fields={schemaFields(schema)} />`. Object properties become nested JSON paths. String, integer, number, boolean, object and array leaves map to field controls. String date formats use date controls. Title, description and enum options are propagated. Use resolved acyclic property schemas with simple ASCII identifiers. Resolve references and unions before calling. The adapter does not validate inputs against the schema. Run `bun run test:unit tests/authoring.test.tsx` here for the authoring helpers.

## Phase 18B — Autocomplete

Use `autocomplete(schemaFields(schema), searchText)` on input change. It returns matching fields with compatible operators and enumerated values. Case-insensitive path and label matches come first with all choices. Other rows contain only matching operator names, labels or value labels. An empty query returns all options. Pass the chosen field to SmartValueInput or use the results in your own combobox.

## Phase 18C — Starter templates

Use `useUnifiedRuleStore.getState().resetRule(ruleTemplate("discount"))` to replace the editor draft. Save current work first. Each call creates a fresh JSON policy. Discount returns 10 for total ≥ 100, otherwise 0. Pricing returns 8 for quantity ≥ 10, otherwise 12. Validation checks email. Access compares role to admin. These are sample policies. Adapt thresholds and map identity fields from trusted application data.

## Phase 18D — Reusable blocks

Create `const blocks = ruleBlocks(localStorage)`. Use `blocks.save("eligible", group)` for a named condition, `blocks.load("eligible")` for an independent copy to insert into another group and `blocks.remove("eligible")` to delete it. Saving the same name replaces the prior copy. Missing blocks return null. Invalid JSON, validation failures and storage errors throw. Use only non-sensitive blocks in browser storage.

## Phase 18E — Bulk editing

Call `editChecks(rule, (check, path) => selected.has(path) ? { ...check, field: "tier" } : check)` and pass the result to the store's setRule once. Each leaf in AND, OR or NONE receives its JSON path. Return a replacement or the original check. The helper clones the input and validates the whole draft. Errors abort the edit before it reaches the store.

## Phase 18F — Inline documentation

Use the Author note field on a constraint in the tree or standard editor. The optional note string travels with the rule JSON independently from the evaluation message. Clearing the field omits the note on JSON export. Do not put secrets in notes. Run the authoring tests to verify read-only display.

## Phase 18G — Collaborative drafts

Use a Yjs Doc connected to an authenticated provider of your choice. Keep one room per access boundary. The adapter shares whole JSON drafts with explicit conflict resolution. Your provider handles transport, persistence and authorization.

```ts
const session = sharedDrafts(doc, "shipping");
const unsubscribe = session.subscribe((choices) => {
  // Render incoming drafts and let the author select or merge concurrent choices.
  showDrafts(choices);
});
const id = session.publish(rule, []);
session.publish(editedRule, [id]);
unsubscribe();
```

Connect publish to a validated editor change, using only the ids of revisions actually edited. Subscribe immediately returns the current choices and observes local and remote transactions. Skip invalid drafts and avoid publishing changes triggered by your subscription. A new draft replaces only the named choices. Simultaneous edits remain as alternatives. Publish a reviewed merge with all resolved ids. A new subscription after disconnection reads the synchronized choices. Run the authoring tests for a two-document update exchange and conflict resolution.

## Phase 18H — Localization

Wrap the standard RuleBuilder with BuilderLocale. Supply lang, optional dir (ltr by default) and a messages object keyed by English labels. Operator keys use their wire names. Missing translations fall back to English. Rules and operator identifiers are unchanged.

```tsx
<BuilderLocale
  lang="fa"
  dir="rtl"
  messages={{ Field: "فیلد", "operator.equals": "برابر" }}
>
  <RuleBuilder />
</BuilderLocale>
```

The example translates Field and Equals. The provider covers primary editor labels, group controls and operator choices. Custom components can call useLabels(). Secondary dialogs, validation errors and alternate editors may still show English. Run the authoring tests for RTL rendering.

## Phase 18I — Readable preview

Use `<pre>{previewPolicy(rule)}</pre>` for a deterministic English outline of configured routes, groups, checks, result values and fallback. First match wins. It does not evaluate conditions or resolve dynamic values. Literal values appear in the preview. Restrict its audience accordingly.

## Phase 18J — Complexity advice

Call `advisePolicy(rule)` to read maxDepth and English suggestions for repeated comparisons, more than three nested groups, unreachable routes and contradictions. Depth counts groups above visited leaves. Route indices start at zero. The static analyzer has the same scope as core detectConflicts. Repeated comparisons can be intentional. The helper does not change policy behavior.

### Isolated editors

For an embedded draft, create one store per editor with `const [store] = useState(createRuleStore)`. Call `store.getState().resetRule(structuredClone(rule))` when loading a new draft and pass `store={store}` to RuleBuilder. The canvas and history use the same local store. Omitting it keeps the shared store.
