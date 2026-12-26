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
    <a href="#-quick-start">Quick Start</a> •
    <a href="./docs/components.md">Components</a> •
    <a href="./docs/examples.md">Examples</a> •
    <a href="#-why-visual-builder">Why Visual Builder?</a>
  </p>
</div>

---

Create complex business rules with an intuitive drag-and-drop interface. No more JSON wrestling - build rules visually and export to your rule engine.

```typescript
// Instead of writing complex JSON...
const rule = {
  conditions: [
    {
      and: [
        { field: "$.user.tier", operator: "equals", value: "premium" },
        { field: "$.order.total", operator: "greater-than", value: 100 }
      ],
      result: { discount: 0.15, shipping: "free" }
    }
  ]
};

// Just drag, drop, and configure visually! 🎨
<RuleBuilder 
  onRuleChange={setRule}
  availableFields={fields}
  theme="dark"
/>
```

## 🚀 Why Visual Builder?

**Intuitive Visual Interface**

- 🎨 **Drag & Drop** - Build rules by dragging components onto a canvas
- 🌲 **Tree Structure** - Visual representation of complex nested logic
- 📦 **Component Palette** - Pre-built operators, fields, and logic blocks
- 🎯 **Drop Zones** - Smart targeting for precise rule construction

**Developer-Friendly Experience**

- ⚡ **Real-time Preview** - See JSON output as you build
- 🔄 **Live Evaluation** - Test rules instantly with sample data
- 📈 **History Management** - Undo/redo with 100-entry history
- ⌨️ **Keyboard Shortcuts** - Professional keyboard navigation

**Production-Ready Features**

- 🛡️ **TypeScript Native** - Full type safety and IntelliSense support
- 🎨 **Theme System** - Light/dark modes with full customization
- ♿ **Accessible** - WCAG compliant with screen reader support
- 📱 **Responsive** - Works on desktop, tablet, and mobile devices

**Extensible & Customizable**

- 🔧 **Custom Operators** - Add your own business-specific operators
- 🎛️ **Field Discovery** - Auto-suggest fields from your data schema
- 🌈 **Custom Themes** - Match your application's design system
- 📊 **Export Options** - JSON, TypeScript, or custom formats

## 🎬 Quick Start

```bash
npm install @usex/rule-engine-builder @usex/rule-engine react
```

### Basic Usage

```tsx
import React, { useState } from "react";
import { RuleBuilder } from "@usex/rule-engine-builder";
import { RuleEngine } from "@usex/rule-engine";

function App() {
  const [rule, setRule] = useState(null);

  // Define available fields for your users
  const availableFields = [
    { name: "$.user.tier", type: "string", label: "User Tier" },
    { name: "$.user.age", type: "number", label: "User Age" },
    { name: "$.order.total", type: "number", label: "Order Total" },
    { name: "$.order.items", type: "array", label: "Order Items" },
  ];

  // Test data for live evaluation
  const testData = {
    user: { tier: "premium", age: 28 },
    order: { total: 150, items: ["laptop", "mouse"] },
  };

  return (
    <div className="app">
      <h1>Build Your Business Rules</h1>

      <RuleBuilder
        rule={rule}
        onRuleChange={setRule}
        availableFields={availableFields}
        testData={testData}
        theme="auto"
        showPreview={true}
        showHistory={true}
      />

      {rule && (
        <div className="rule-output">
          <h3>Generated Rule:</h3>
          <pre>{JSON.stringify(rule, null, 2)}</pre>

          <button onClick={() => testRule()}>Test Rule</button>
        </div>
      )}
    </div>
  );

  async function testRule() {
    if (!rule) return;

    const result = await RuleEngine.evaluate(rule, testData);
    console.log("Rule Result:", result);
  }
}
```

## 🏗️ Core Components

### RuleBuilder (Main Component)

The primary visual rule construction interface.

```tsx
<RuleBuilder
  rule={rule} // Current rule state
  onRuleChange={setRule} // Callback when rule changes
  availableFields={fields} // Available fields for selection
  testData={testData} // Sample data for live testing
  theme="dark" // Theme: 'light' | 'dark' | 'auto'
  showPreview={true} // Show JSON preview panel
  showHistory={true} // Enable undo/redo functionality
  customOperators={operators} // Custom business operators
  onValidationError={onError} // Validation error callback
  className="my-rule-builder" // Custom CSS classes
/>
```

### RuleEvaluator

Real-time rule evaluation with visual feedback.

```tsx
<RuleEvaluator
  rule={rule}
  testData={testData}
  engine={RuleEngine}
  onResult={handleResult}
  showSteps={true} // Show evaluation steps
  highlightActive={true} // Highlight active rule paths
/>
```

### ModernConstraintEditor

Advanced constraint editing with intelligent suggestions.

```tsx
<ModernConstraintEditor
  constraint={constraint}
  onConstraintChange={setConstraint}
  availableFields={fields}
  operators={operators}
  showFieldSuggestions={true}
  allowCustomFields={true}
/>
```

## 🔧 Component Showcase

### Building Blocks

The visual builder provides intuitive components for every rule element:

#### Logic Operators

- **AND** - All conditions must be true
- **OR** - Any condition must be true
- **NONE** - No conditions must be true

#### Comparison Operators

- **Equals (=)** - Exact value matching
- **Greater Than (>)** - Numeric comparison
- **Contains** - Array/string inclusion
- **Matches** - Regular expression patterns

#### Field Selectors

- **JSONPath Fields** - `$.user.profile.name`
- **Nested Properties** - Deep object navigation
- **Array Elements** - `$.items[0].price`
- **Custom Fields** - User-defined properties

#### Value Inputs

- **Static Values** - Fixed strings, numbers, booleans
- **Dynamic References** - `$.other.field`
- **Arrays** - Multiple value selection
- **Date/Time** - Calendar and time pickers

## 🎯 Real-World Examples

### E-commerce Discount Builder

```tsx
function DiscountRuleBuilder() {
  const [discountRule, setDiscountRule] = useState(null);

  const ecommerceFields = [
    {
      name: "$.customer.tier",
      type: "string",
      label: "Customer Tier",
      options: ["bronze", "silver", "gold", "platinum"],
    },
    { name: "$.cart.total", type: "number", label: "Cart Total" },
    { name: "$.cart.itemCount", type: "number", label: "Number of Items" },
    { name: "$.customer.isFirstOrder", type: "boolean", label: "First Order" },
    { name: "$.promotions.active", type: "array", label: "Active Promotions" },
  ];

  const customOperators = [
    {
      name: "is-weekend",
      label: "Is Weekend",
      category: "datetime",
      description: "Check if current date is weekend",
    },
    {
      name: "bulk-discount-eligible",
      label: "Bulk Discount Eligible",
      category: "business",
      description: "Check if order qualifies for bulk pricing",
    },
  ];

  return (
    <div className="discount-builder">
      <h2>Discount Rule Builder</h2>

      <RuleBuilder
        rule={discountRule}
        onRuleChange={setDiscountRule}
        availableFields={ecommerceFields}
        customOperators={customOperators}
        theme="light"
        resultTemplate={{
          discount: 0,
          code: "",
          message: "",
          expires: null,
        }}
      />
    </div>
  );
}
```

### User Access Control Builder

```tsx
function AccessControlBuilder() {
  const [accessRule, setAccessRule] = useState(null);

  const accessFields = [
    { name: "$.user.role", type: "string", label: "User Role" },
    { name: "$.user.department", type: "string", label: "Department" },
    { name: "$.user.clearanceLevel", type: "number", label: "Clearance Level" },
    {
      name: "$.resource.sensitivity",
      type: "string",
      label: "Resource Sensitivity",
    },
    { name: "$.session.duration", type: "number", label: "Session Duration" },
    { name: "$.time.currentHour", type: "number", label: "Current Hour" },
  ];

  return (
    <div className="access-builder">
      <h2>Access Control Rules</h2>

      <RuleBuilder
        rule={accessRule}
        onRuleChange={setAccessRule}
        availableFields={accessFields}
        theme="dark"
        showHistory={true}
        resultTemplate={{
          allowed: false,
          permissions: [],
          expires: null,
          reason: "",
        }}
      />

      <RuleEvaluator
        rule={accessRule}
        testData={sampleUserSession}
        showSteps={true}
        onResult={(result) => {
          console.log("Access Decision:", result);
        }}
      />
    </div>
  );
}
```

### Form Validation Builder

```tsx
function ValidationBuilder() {
  const [validationRules, setValidationRules] = useState([]);

  const formFields = [
    { name: "email", type: "string", label: "Email Address" },
    { name: "password", type: "string", label: "Password" },
    { name: "confirmPassword", type: "string", label: "Confirm Password" },
    { name: "age", type: "number", label: "Age" },
    { name: "country", type: "string", label: "Country" },
    { name: "acceptTerms", type: "boolean", label: "Accept Terms" },
  ];

  return (
    <div className="validation-builder">
      <h2>Form Validation Rules</h2>

      {validationRules.map((rule, index) => (
        <div key={index} className="validation-rule">
          <h3>Rule {index + 1}</h3>

          <RuleBuilder
            rule={rule}
            onRuleChange={(newRule) => {
              const updated = [...validationRules];
              updated[index] = newRule;
              setValidationRules(updated);
            }}
            availableFields={formFields}
            mode="validation"
            showPreview={false}
          />
        </div>
      ))}

      <button onClick={() => addValidationRule()}>Add Validation Rule</button>
    </div>
  );
}
```

## 🎨 Advanced Features

### Custom Themes

```tsx
const customTheme = {
  colors: {
    primary: "#6366f1",
    secondary: "#10b981",
    background: "#f8fafc",
    surface: "#ffffff",
    text: "#1f2937",
    border: "#e5e7eb",
  },
  spacing: {
    sm: "0.5rem",
    md: "1rem",
    lg: "1.5rem",
  },
  borderRadius: "0.75rem",
  shadows: {
    sm: "0 1px 2px rgba(0, 0, 0, 0.05)",
    md: "0 4px 6px rgba(0, 0, 0, 0.1)",
  },
};

<RuleBuilder
  rule={rule}
  onRuleChange={setRule}
  theme={customTheme}
  availableFields={fields}
/>;
```

### Field Discovery

```tsx
// Auto-discover fields from your data schema
const fields = useFieldDiscovery(sampleData, {
  maxDepth: 3,
  includeArrays: true,
  typeInference: true,
});

<RuleBuilder
  rule={rule}
  onRuleChange={setRule}
  availableFields={fields}
  allowFieldDiscovery={true}
  onFieldDiscovered={(field) => {
    console.log("New field discovered:", field);
  }}
/>;
```

### History Management

```tsx
function RuleBuilderWithHistory() {
  const [rule, setRule] = useState(null);
  const { history, undo, redo, canUndo, canRedo } = useRuleHistory();

  return (
    <div>
      <div className="history-controls">
        <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          ↶ Undo
        </button>

        <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)">
          ↷ Redo
        </button>

        <span className="history-count">
          Step {history.currentIndex + 1} of {history.entries.length}
        </span>
      </div>

      <RuleBuilder
        rule={rule}
        onRuleChange={setRule}
        showHistory={true}
        maxHistoryEntries={100}
      />
    </div>
  );
}
```

### Keyboard Shortcuts

The builder supports professional keyboard navigation:

| Shortcut | Action                       |
| -------- | ---------------------------- |
| `Ctrl+Z` | Undo last change             |
| `Ctrl+Y` | Redo last undone change      |
| `Ctrl+D` | Duplicate selected component |
| `Delete` | Remove selected component    |
| `Tab`    | Navigate between components  |
| `Enter`  | Edit selected component      |
| `Escape` | Cancel current operation     |
| `Ctrl+S` | Export rule (custom handler) |

## 🏎️ Performance & Optimization

### Virtual Scrolling

For large rule sets, the builder uses virtual scrolling:

```tsx
<RuleBuilder
  rule={complexRule}
  onRuleChange={setRule}
  virtualScrolling={true}
  itemHeight={60}
  maxVisibleItems={50}
/>
```

### Lazy Loading

Components are loaded on-demand for better performance:

```tsx
const LazyRuleBuilder = lazy(() => import("@usex/rule-engine-builder"));

function App() {
  return (
    <Suspense fallback={<div>Loading rule builder...</div>}>
      <LazyRuleBuilder />
    </Suspense>
  );
}
```

### Optimized Rendering

```tsx
// Use memo for expensive field calculations
const availableFields = useMemo(
  () => generateFieldsFromSchema(schema),
  [schema],
);

// Debounce rule changes to reduce re-renders
const debouncedOnChange = useMemo(() => debounce(setRule, 300), []);

<RuleBuilder
  rule={rule}
  onRuleChange={debouncedOnChange}
  availableFields={availableFields}
  optimizeRendering={true}
/>;
```

## 🎓 TypeScript Support

Full type safety for all components and props:

```tsx
interface CustomField {
  name: string;
  type: "string" | "number" | "boolean" | "array" | "object";
  label: string;
  description?: string;
  options?: string[];
  validation?: {
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: string;
  };
}

interface CustomRule<T = any> {
  id: string;
  conditions: Condition<T>[];
  result?: T;
  metadata?: {
    name: string;
    description: string;
    created: Date;
    modified: Date;
  };
}

// Type-safe rule builder
const Builder = () => {
  const [rule, setRule] = useState<CustomRule<DiscountResult>>(null);

  return (
    <RuleBuilder<DiscountResult>
      rule={rule}
      onRuleChange={setRule}
      availableFields={typedFields}
      resultType="discount"
    />
  );
};
```

## 🧪 Testing Components

```tsx
import { render, screen, fireEvent } from "@testing-library/react";
import { RuleBuilder } from "@usex/rule-engine-builder";

describe("RuleBuilder", () => {
  const mockFields = [
    { name: "age", type: "number", label: "Age" },
    { name: "country", type: "string", label: "Country" },
  ];

  it("should render field palette", () => {
    render(
      <RuleBuilder availableFields={mockFields} onRuleChange={jest.fn()} />,
    );

    expect(screen.getByText("Age")).toBeInTheDocument();
    expect(screen.getByText("Country")).toBeInTheDocument();
  });

  it("should handle drag and drop", () => {
    const onChange = jest.fn();

    render(
      <RuleBuilder availableFields={mockFields} onRuleChange={onChange} />,
    );

    const ageField = screen.getByText("Age");
    const dropZone = screen.getByTestId("drop-zone");

    fireEvent.dragStart(ageField);
    fireEvent.drop(dropZone);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        conditions: expect.arrayContaining([
          expect.objectContaining({
            field: "age",
          }),
        ]),
      }),
    );
  });
});
```

## 📚 Documentation & Resources

- 🏗️ **[Component Guide](./docs/components.md)** - Detailed component documentation
- 🎨 **[Theming Guide](./docs/theming.md)** - Customization and styling
- ⌨️ **[Keyboard Shortcuts](./docs/shortcuts.md)** - Complete keyboard reference
- 🔧 **[Integration Examples](./docs/integration.md)** - Framework-specific examples
- 🎯 **[Best Practices](./docs/best-practices.md)** - Performance and UX guidelines
- 📋 **[Changelog](./CHANGELOG.md)** - Version history and updates

## 🤝 Contributing

We welcome contributions! Whether it's:

- 🐛 Bug reports and fixes
- ✨ New components or features
- 📖 Documentation improvements
- 🎨 Theme contributions

See our [Contributing Guide](../../CONTRIBUTING.md) for details.

### Development Setup

```bash
# Clone the repository
git clone https://github.com/ali-master/rule-engine.git
cd rule-engine/packages/builder

# Install dependencies
pnpm install

# Start development server
pnpm dev

# Run tests
pnpm test

# Build for production
pnpm build
```

## 🆚 Why Choose This Builder?

| Feature              | @usex/rule-engine-builder | React QueryBuilder | React Awesome Query Builder |
| -------------------- | ------------------------- | ------------------ | --------------------------- |
| TypeScript Native    | ✅                        | ⚠️ Partial         | ⚠️ Partial                  |
| Drag & Drop          | ✅                        | ❌                 | ✅                          |
| Real-time Evaluation | ✅                        | ❌                 | ❌                          |
| History/Undo         | ✅                        | ❌                 | ❌                          |
| Custom Themes        | ✅                        | ⚠️ Limited         | ✅                          |
| Mobile Responsive    | ✅                        | ⚠️ Partial         | ❌                          |
| JSONPath Support     | ✅                        | ❌                 | ❌                          |
| Bundle Size          | 45KB                      | 120KB              | 180KB                       |
| Tree Visualization   | ✅                        | ❌                 | ✅                          |
| Keyboard Shortcuts   | ✅                        | ❌                 | ❌                          |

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
