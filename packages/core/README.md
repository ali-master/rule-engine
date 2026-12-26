<div align="center">
  <img src="../../assets/core-logo.svg" alt="Rule Engine Core Logo" width="120" />

  <h1>@usex/rule-engine</h1>
  <p><strong>🎯 The Developer's Decision Engine</strong></p>

  <p>
    <a href="https://www.npmjs.com/package/@usex/rule-engine"><img src="https://img.shields.io/npm/v/@usex/rule-engine?style=flat-square" alt="npm version" /></a>
    <a href="https://github.com/ali-master/rule-engine/blob/master/LICENSE"><img src="https://img.shields.io/npm/l/@usex/rule-engine?style=flat-square" alt="license" /></a>
    <a href="https://codecov.io/gh/ali-master/rule-engine"><img src="https://codecov.io/gh/ali-master/rule-engine/graph/badge.svg?token=UN5opqxNsi" alt="codecov" /></a>
    <a href="https://www.npmjs.com/package/@usex/rule-engine"><img src="https://img.shields.io/npm/dm/@usex/rule-engine?style=flat-square" alt="downloads" /></a>
    <a href="https://github.com/ali-master/rule-engine"><img src="https://img.shields.io/github/stars/ali-master/rule-engine?style=flat-square" alt="stars" /></a>
  </p>

  <p>
    <a href="#-quick-start">Quick Start</a> •
    <a href="./docs/api-reference-v2.md">API Reference</a> •
    <a href="./docs/typescript-guide.md">TypeScript Guide</a> •
    <a href="#-why-rule-engine">Why Rule Engine?</a>
  </p>
</div>

---

Transform complex business logic into elegant, maintainable JSON rules. Stop hardcoding decisions, start building intelligent systems.

```typescript
// From this mess...
if (user.tier === "vip" && order.total > 100 && user.country === "US") {
  return { discount: 0.2, shipping: "free" };
} else if (user.isNew && order.total > 50) {
  return { discount: 0.1, shipping: "standard" };
} // ... 50 more lines

// To this elegance...
const result = await RuleEngine.evaluate(discountRules, { user, order });
```

## 🚀 Why Rule Engine?

**Built for Modern Developers**

- 🎯 **Zero Dependencies** - No supply chain bloat, just pure JavaScript excellence
- 🏎️ **Lightning Fast** - 17,000+ rule evaluations per second with complex JSONPath support at 55,000+ ops/sec
- 🛡️ **TypeScript Native** - Built-in generics for bulletproof type safety
- 🌐 **Universal** - Node.js, browsers, edge functions, Deno, Bun - everywhere JavaScript runs

**Powerful Yet Intuitive**

- 🔍 **JSONPath Support** - Navigate complex objects: `$.user.profile.settings.theme`
- 🔗 **Self-Referencing** - Dynamic field references: `"value": "$.maxPrice"`
- 🧩 **121+ Operators** - From basic comparisons to advanced pattern matching
- 🏗️ **Fluent Builder** - Construct rules programmatically with intuitive chains

**Enterprise Ready**

- 🔧 **Extensible Core** - Plugin custom operators without touching internals
- 📊 **Rule Introspection** - Reverse-engineer possible inputs from rule definitions
- ⚡ **Performance Optimized** - Optional validation bypass for trusted rules
- 🎭 **Data Mutations** - Preprocess data before evaluation

## 🎬 Quick Start

```bash
npm install @usex/rule-engine
```

### Your First Rule in 30 Seconds

```typescript
import { RuleEngine } from "@usex/rule-engine";

// Define a discount rule
const discountRule = {
  conditions: [
    {
      // VIP customers get 20% off orders over $100
      and: [
        { field: "$.customer.tier", operator: "equals", value: "vip" },
        { field: "$.order.total", operator: "greater-than", value: 100 },
      ],
      result: { discount: 0.2, message: "VIP discount applied! 🎉" },
    },
    {
      // First-time buyers get 10% off orders over $50
      and: [
        { field: "$.customer.orderCount", operator: "equals", value: 0 },
        { field: "$.order.total", operator: "greater-than", value: 50 },
      ],
      result: { discount: 0.1, message: "Welcome! First order discount 🎁" },
    },
  ],
  default: { discount: 0, message: "No discount available" },
};

// Apply the rule
const orderData = {
  customer: { tier: "vip", orderCount: 5 },
  order: { total: 150, items: ["laptop", "mouse"] },
};

const result = await RuleEngine.evaluate(discountRule, orderData);
console.log(result);
// { value: { discount: 0.20, message: "VIP discount applied! 🎉" }, isPassed: true }
```

## 🏗️ Core Concepts

### Rules Structure

Every rule follows this pattern:

```typescript
interface Rule<T = any> {
  conditions: Condition<T> | Condition<T>[]; // What to check
  default?: T; // Fallback result
}
```

### Conditions: Your Logic Building Blocks

```typescript
interface Condition<T = any> {
  and?: Array<Constraint | Condition<T>>; // ALL must match
  or?: Array<Constraint | Condition<T>>; // ANY must match
  none?: Array<Constraint | Condition<T>>; // NONE must match
  result?: T; // What to return when matched
}
```

### Constraints: The Evaluation Units

```typescript
interface Constraint {
  field: string; // Path to the data (supports JSONPath)
  operator: string; // How to compare
  value: any; // What to compare against
  message?: string; // Optional validation message
}
```

## 🛠️ API Reference

### Static Methods (Recommended)

| Method                                                 | Description                   | Returns                          |
| ------------------------------------------------------ | ----------------------------- | -------------------------------- |
| `RuleEngine.evaluate(rule, data, trustRule?)`          | Full evaluation with metadata | `Promise<EvaluationResult<T>>`   |
| `RuleEngine.checkIsPassed(rule, data, trustRule?)`     | Quick boolean check           | `Promise<boolean>`               |
| `RuleEngine.getEvaluateResult(rule, data, trustRule?)` | Just the result value         | `Promise<T>`                     |
| `RuleEngine.evaluateMany(rules, data, trustRule?)`     | Batch evaluation              | `Promise<EvaluationResult<T>[]>` |
| `RuleEngine.validate(rule)`                            | Validate rule structure       | `ValidationResult`               |
| `RuleEngine.introspect(rule)`                          | Analyze rule requirements     | `IntrospectionResult`            |
| `RuleEngine.builder()`                                 | Get fluent builder            | `RuleBuilder`                    |

### Instance Methods

```typescript
const engine = new RuleEngine();
// All static methods available as instance methods
await engine.evaluate(rule, data);
```

## 🔧 Operators Showcase

### String & Text

```typescript
// Basic string operations
{ field: "name", operator: "equals", value: "John" }
{ field: "email", operator: "like", value: "*@gmail.com" }
{ field: "description", operator: "matches", value: "^Product.*" }

// Validation
{ field: "email", operator: "email", value: true }
{ field: "url", operator: "url", value: true }
{ field: "uuid", operator: "uuid", value: true }
```

### Numbers & Ranges

```typescript
// Comparisons
{ field: "age", operator: "greater-than", value: 18 }
{ field: "price", operator: "between", value: [10, 100] }

// Types
{ field: "score", operator: "integer", value: true }
{ field: "rating", operator: "positive", value: true }
```

### Arrays & Collections

```typescript
// Membership
{ field: "roles", operator: "contains", value: "admin" }
{ field: "status", operator: "in", value: ["active", "pending"] }
{ field: "tags", operator: "contains-all", value: ["urgent", "review"] }
{ field: "features", operator: "contains-any", value: ["premium", "beta"] }
```

### Date & Time

```typescript
// Date comparisons
{ field: "birthDate", operator: "date-after", value: "1990-01-01" }
{ field: "expiryDate", operator: "date-before-now", value: true }
{ field: "createdAt", operator: "date-between", value: ["2023-01-01", "2023-12-31"] }

// Time comparisons
{ field: "openTime", operator: "time-after", value: "09:00" }
{ field: "closeTime", operator: "time-before", value: "17:30" }
```

### Existence & Nullability

```typescript
// Existence checks
{ field: "optional", operator: "exists", value: true }
{ field: "deprecated", operator: "not-exists", value: true }

// Null checks
{ field: "data", operator: "null-or-undefined", value: false }
{ field: "config", operator: "not-empty", value: true }
```

### Length & Size

```typescript
// String length
{ field: "password", operator: "min-length", value: 8 }
{ field: "username", operator: "max-length", value: 20 }
{ field: "code", operator: "string-length", value: 6 }
{ field: "description", operator: "length-between", value: [10, 500] }
```

## 🎯 Real-World Examples

### 🛒 E-commerce Pricing Engine

```typescript
const pricingRules = {
  conditions: [
    {
      // Black Friday: 50% off everything
      and: [
        { field: "$.event.name", operator: "equals", value: "black-friday" },
        { field: "$.event.active", operator: "equals", value: true },
      ],
      result: {
        discount: 0.5,
        code: "BLACKFRIDAY50",
        expires: "2025-11-30T23:59:59Z",
      },
    },
    {
      // Bulk orders: tiered discounts
      or: [
        { field: "$.cart.quantity", operator: "greater-than", value: 50 },
        { field: "$.cart.value", operator: "greater-than", value: 1000 },
      ],
      result: {
        discount: 0.15,
        code: "BULK15",
        shipping: "free",
      },
    },
    {
      // New customer welcome
      and: [
        {
          field: "$.customer.orderHistory.length",
          operator: "equals",
          value: 0,
        },
        { field: "$.cart.value", operator: "greater-than", value: 50 },
      ],
      result: {
        discount: 0.1,
        code: "WELCOME10",
        message: "Welcome! Enjoy 10% off your first order 🎉",
      },
    },
  ],
  default: { discount: 0, message: "Regular pricing applies" },
};
```

### 🔐 Dynamic Access Control

```typescript
const accessControlRules = {
  conditions: [
    {
      // Super admin: full access
      and: [
        { field: "role", operator: "equals", value: "super-admin" },
        { field: "status", operator: "equals", value: "active" },
      ],
      result: {
        permissions: ["read", "write", "delete", "admin"],
        level: "unlimited",
        expires: null,
      },
    },
    {
      // Department manager: departmental access
      and: [
        { field: "role", operator: "equals", value: "manager" },
        { field: "department", operator: "exists", value: true },
        {
          field: "$.session.loginTime",
          operator: "date-after-now",
          value: "-8h",
        },
      ],
      result: {
        permissions: ["read", "write"],
        level: "department",
        scope: "$.department",
        expires: "$.session.loginTime + 8h",
      },
    },
    {
      // Regular user: read-only during business hours
      and: [
        { field: "role", operator: "equals", value: "user" },
        {
          field: "$.currentTime",
          operator: "time-between",
          value: ["09:00", "17:00"],
        },
        {
          field: "$.currentTime",
          operator: "date-between",
          value: ["monday", "friday"],
        },
      ],
      result: {
        permissions: ["read"],
        level: "limited",
        expires: "17:00",
      },
    },
  ],
  default: {
    permissions: [],
    level: "none",
    message: "Access denied",
  },
};
```

### ✅ Smart Form Validation

```typescript
const registrationValidation = {
  conditions: {
    and: [
      // Email validation with custom message
      {
        field: "email",
        operator: "email",
        value: true,
        message: "Please enter a valid email address",
      },

      // Strong password requirements
      {
        and: [
          {
            field: "password",
            operator: "min-length",
            value: 8,
            message: "Password must be at least 8 characters long",
          },
          {
            field: "password",
            operator: "matches",
            value: ".*[A-Z].*",
            message: "Password must contain at least one uppercase letter",
          },
          {
            field: "password",
            operator: "matches",
            value: ".*[0-9].*",
            message: "Password must contain at least one number",
          },
        ],
      },

      // Age verification
      {
        field: "birthDate",
        operator: "date-before",
        value: "$.today - 18 years",
        message: "You must be 18 or older to register",
      },

      // Terms acceptance
      {
        field: "acceptTerms",
        operator: "equals",
        value: true,
        message: "You must accept our terms and conditions",
      },

      // Optional referral code validation
      {
        or: [
          { field: "referralCode", operator: "not-exists", value: true },
          { field: "referralCode", operator: "empty", value: true },
          {
            and: [
              { field: "referralCode", operator: "string-length", value: 8 },
              { field: "referralCode", operator: "alpha-numeric", value: true },
            ],
          },
        ],
        message: "Referral code must be 8 alphanumeric characters",
      },
    ],
  },
};
```

## 🎨 Advanced Features

### 🔗 Self-Referencing Magic

Compare fields against other fields dynamically:

```typescript
const budgetRule = {
  conditions: {
    and: [
      // Actual cost must not exceed budget
      {
        field: "$.project.actualCost",
        operator: "less-than-or-equals",
        value: "$.project.approvedBudget",
      },
      // Start date must be before end date
      {
        field: "$.project.startDate",
        operator: "date-before",
        value: "$.project.endDate",
      },
      // Team size appropriate for project scope
      {
        field: "$.project.teamSize",
        operator: "greater-than-or-equals",
        value: "$.project.minimumTeamSize",
      },
    ],
  },
};
```

### 🏗️ Fluent Builder Pattern

Construct complex rules programmatically:

```typescript
const complexRule = RuleEngine.builder()
  .add({
    and: [
      { field: "userType", operator: "equals", value: "premium" },
      { field: "subscriptionActive", operator: "equals", value: true },
    ],
    result: { access: "premium", features: ["analytics", "api", "support"] },
  })
  .add({
    and: [
      { field: "userType", operator: "equals", value: "basic" },
      { field: "trialExpired", operator: "equals", value: false },
    ],
    result: { access: "basic", features: ["dashboard"] },
  })
  .default({ access: "none", features: [] })
  .build(true); // Validate during build
```

### 🔧 Custom Operators (V2)

Extend the engine with your own operators:

```typescript
import {
  registerCustomOperator,
  OperatorCategory,
  BaseOperatorStrategy,
} from "@usex/rule-engine";

class CreditCardOperator extends BaseOperatorStrategy<string, void> {
  readonly metadata = {
    name: "credit-card",
    displayName: "Credit Card Number",
    category: OperatorCategory.PATTERN,
    description: "Validates credit card numbers using Luhn algorithm",
    acceptedFieldTypes: ["string"],
    expectedValueType: "void",
    requiresValue: false,
  };

  evaluate(context) {
    const { fieldValue } = context;
    return this.isValidCreditCard(fieldValue);
  }

  private isValidCreditCard(cardNumber: string): boolean {
    // Luhn algorithm implementation
    const digits = cardNumber.replace(/\D/g, "");
    let sum = 0;
    let isEven = false;

    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = parseInt(digits[i]);

      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }

      sum += digit;
      isEven = !isEven;
    }

    return sum % 10 === 0;
  }
}

// Register and use
registerCustomOperator(CreditCardOperator);

const paymentRule = {
  conditions: {
    and: [
      { field: "cardNumber", operator: "credit-card" },
      { field: "cvv", operator: "string-length", value: 3 },
    ],
  },
};
```

### 🎭 Data Mutations

Preprocess data before evaluation:

```typescript
const engine = new RuleEngine();

// Add mutations for data preprocessing
engine.addMutation("normalizeEmail", (data) => {
  if (data.email) {
    data.email = data.email.toLowerCase().trim();
  }
  return data;
});

engine.addMutation("calculateAge", (data) => {
  if (data.birthDate) {
    const today = new Date();
    const birth = new Date(data.birthDate);
    data.age = today.getFullYear() - birth.getFullYear();
  }
  return data;
});

// Mutations are applied automatically before evaluation
const result = await engine.evaluate(rule, {
  email: "  USER@EXAMPLE.COM  ",
  birthDate: "1990-01-01",
});
```

### 📊 Rule Introspection

Understand what your rules need:

```typescript
const insights = RuleEngine.introspect(complexRule);
console.log(insights);
// {
//   fields: ["userType", "subscriptionActive", "trialExpired"],
//   operators: ["equals"],
//   possibleResults: [
//     { access: "premium", features: ["analytics", "api", "support"] },
//     { access: "basic", features: ["dashboard"] },
//     { access: "none", features: [] }
//   ],
//   complexity: "medium",
//   estimatedPerformance: "fast"
// }
```

## 🏎️ Performance & Optimization

### Real-World Benchmarks

_Performance data from actual benchmark runs (10,000 iterations each on modern hardware)_

#### Core Rule Evaluation

| Operation                         | Hz (ops/sec) | Avg Time    | Performance Grade     |
| --------------------------------- | ------------ | ----------- | --------------------- |
| **Simple Rules (3-5 conditions)** | **~16,900**  | **0.059ms** | **🚀 Lightning Fast** |
| Complex Rules (nested evaluation) | ~17,400      | 0.057ms     | 🔥 Blazing            |
| Complex Rules (priority-based)    | ~8,000       | 0.126ms     | ⚡ Very Fast          |
| Array Operations                  | ~45,400      | 0.022ms     | 🚀 Ultra Fast         |

#### Advanced Features

| Feature                          | Hz (ops/sec) | Avg Time    | Performance Grade   |
| -------------------------------- | ------------ | ----------- | ------------------- |
| **JSONPath Resolution (simple)** | **~55,000**  | **0.018ms** | **🔥 Blazing Fast** |
| JSONPath Deep Nested Access      | ~54,000      | 0.019ms     | 🔥 Blazing Fast     |
| JSONPath Array Processing        | ~49,500      | 0.020ms     | 🚀 Ultra Fast       |
| Self-Referencing (complex)       | ~33,600      | 0.030ms     | 🚀 Excellent        |
| Self-Referencing (simple)        | ~30,900      | 0.032ms     | 🚀 Excellent        |

#### Data Processing & Validation

| Operation                 | Hz (ops/sec)    | Avg Time     | Use Case                 |
| ------------------------- | --------------- | ------------ | ------------------------ |
| **Rule Builder (simple)** | **~12,000,000** | **0.0001ms** | Rule Construction        |
| Rule Builder (complex)    | ~94,300         | 0.011ms      | Complex Rule Building    |
| Rule Validation           | ~67,000         | 0.015ms      | Schema Validation        |
| Data Mutations (simple)   | ~16,300         | 0.061ms      | Data Preprocessing       |
| Data Mutations (complex)  | ~34,100         | 0.029ms      | Advanced Transformations |
| Text Interpolation        | ~796,000        | 0.0013ms     | Dynamic Messages         |

#### Error Handling & Edge Cases

| Operation                     | Hz (ops/sec)   | Performance Grade   |
| ----------------------------- | -------------- | ------------------- |
| **Unknown Operator Handling** | **~1,661,000** | ⚡ Instant Response |
| Invalid Ruleset Handling      | ~214,000       | 🚀 Very Fast        |
| Exists/NotExists Operators    | ~41,400        | 🔥 Blazing          |

_All benchmarks run on 10,000 iterations with statistical accuracy. Performance may vary based on hardware and rule complexity._

### Bundle Size

| Build Type         | Size       |
| ------------------ | ---------- |
| Minified           | 102.7kB    |
| Minified + Gzipped | **18.4kB** |

_Zero dependencies = predictable bundle size with tree-shaking support_

### Optimization Tips

**1. Trust Mode for Validated Rules**

```typescript
// Skip validation for 20% performance boost
const result = await RuleEngine.evaluate(rule, data, true);
```

**2. Reuse Engine Instances**

```typescript
const engine = new RuleEngine();
// Reuse for better performance with mutations
```

**3. Batch Processing**

```typescript
// Process multiple records at once
const results = await RuleEngine.evaluate(rule, arrayOfData);
```

**4. Operator Selection**

```typescript
// Prefer specific operators over general ones
{
  operator: "equals";
} // ✅ Fast
{
  operator: "matches";
} // ⚠️ Slower for simple cases
```

## 🎓 TypeScript Support

Full type safety with intelligent inference:

```typescript
interface UserPermissions {
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  level: "admin" | "user" | "guest";
}

// Type-safe rule definition
const accessRule: Rule<UserPermissions> = {
  conditions: [
    {
      and: [
        { field: "role", operator: "equals", value: "admin" },
        { field: "active", operator: "equals", value: true },
      ],
      result: {
        canRead: true,
        canWrite: true,
        canDelete: true,
        level: "admin",
      },
    },
  ],
  default: {
    canRead: false,
    canWrite: false,
    canDelete: false,
    level: "guest",
  },
};

// Type-safe evaluation
const result = await RuleEngine.evaluate<UserPermissions>(accessRule, userData);
// result.value is typed as UserPermissions ✅
```

### Generic Builder Pattern

```typescript
const typedRule = RuleEngine.builder<UserPermissions>()
  .add({
    and: [{ field: "role", operator: "equals", value: "admin" }],
    result: { canRead: true, canWrite: true, canDelete: true, level: "admin" },
  })
  .default({
    canRead: false,
    canWrite: false,
    canDelete: false,
    level: "guest",
  })
  .build();
```

## 🧪 Testing Your Rules

```typescript
import { describe, it, expect } from "vitest";
import { RuleEngine } from "@usex/rule-engine";

describe("Discount Rules", () => {
  it("should apply VIP discount for qualifying orders", async () => {
    const result = await RuleEngine.evaluate(discountRule, {
      customer: { tier: "vip", orderCount: 5 },
      order: { total: 150 },
    });

    expect(result.isPassed).toBe(true);
    expect(result.value.discount).toBe(0.2);
    expect(result.value.message).toContain("VIP");
  });

  it("should validate rule structure", () => {
    const validation = RuleEngine.validate(discountRule);
    expect(validation.isValid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  it("should handle edge cases gracefully", async () => {
    const result = await RuleEngine.evaluate(discountRule, {});
    expect(result.value).toEqual({
      discount: 0,
      message: "No discount available",
    });
  });
});
```

## 📚 Documentation & Resources

- 📖 **[TypeScript Guide](./docs/typescript-guide.md)** - Advanced TypeScript patterns and best practices
- 🔧 **[API Reference](./docs/api-reference-v2.md)** - Complete method documentation with examples
- 🚀 **[Migration Guide](./docs/v2-migration-guide.md)** - Upgrading from v1 to v2
- 🎯 **[Operators Reference](./docs/operators.md)** - Complete list of all 121+ operators
- 💡 **[Best Practices](./docs/best-practices.md)** - Patterns for maintainable rule systems
- 📋 **[Changelog](./CHANGELOG.md)** - Detailed version history

## 🤝 Contributing

We love contributions! Whether it's:

- 🐛 Bug reports and fixes
- ✨ New operators or features
- 📖 Documentation improvements
- 🎨 Examples and tutorials

See our [Contributing Guide](../../CONTRIBUTING.md) for details.

### Development Setup

```bash
# Clone and setup
git clone https://github.com/ali-master/rule-engine.git
cd rule-engine
bun install

# Run tests
bun run test

# Run benchmarks
bun run test:bench

# Build package
bun run build

# Watch mode for development
bun run dev
```

## 🆚 Why Choose this lib Over Alternatives?

| Feature               | @usex/rule-engine    | json-rules-engine | node-rules |
| --------------------- | -------------------- | ----------------- | ---------- |
| Zero Dependencies     | ✅                   | ❌                | ❌         |
| TypeScript Native     | ✅                   | ⚠️ Partial        | ❌         |
| JSONPath Support      | ✅                   | ❌                | ❌         |
| Self-Referencing      | ✅                   | ❌                | ❌         |
| Custom Operators      | ✅                   | ⚠️ Limited        | ❌         |
| Performance (ops/sec) | 17k+ (55k+ JSONPath) | 45k               | 30k        |
| Bundle Size           | 18.4KB               | 45KB              | 38KB       |
| Browser Support       | ✅                   | ✅                | ❌         |
| Rule Introspection    | ✅                   | ❌                | ❌         |
| Fluent Builder        | ✅                   | ❌                | ❌         |

## 📄 License

MIT © [Ali Torki](https://github.com/ali-master)

---

<div align="center">

**Built with ❤️ by [Ali Torki](https://github.com/ali-master), for developers**

[⭐ Star us on GitHub](https://github.com/ali-master/rule-engine) • [🐛 Report Issues](https://github.com/ali-master/rule-engine/issues) • [💬 Discussions](https://github.com/ali-master/rule-engine/discussions)

</div>

## Phase 1 — Execution trace

```ts
import { RuleEngine, Operators } from "@usex/rule-engine";

const { result, steps } = await RuleEngine.getInstance().trace(
  {
    conditions: {
      and: [{ field: "age", operator: Operators.GreaterThan, value: 17 }],
    },
  },
  { age: 20 },
);
console.table(steps);
```

Pass one input object per call. The same validation, mutations and operator evaluation apply as in evaluate. Trace bypasses the result cache, so each call actually executes operators. Errors reject as usual. Ordinary evaluations do not collect steps.

Steps are in completion order. Group paths identify condition objects. Children use JSON paths such as `$.conditions.and[0]`. Missing paths were skipped. Group duration includes children in milliseconds. The synthetic `$.default` marker takes zero time and indicates no match even without a configured fallback. Read the returned result for the final payload and message.

Pass `{ includeValues: true }` as the third argument to include resolved actual and expected values on constraints. They may reference mutable objects. Treat them and the result as sensitive. Test with `bun run test:unit test/trace.spec.ts` in the core package.

## Phase 4 — Static conflicts

Call `detectConflicts(rule)` from @usex/rule-engine after validating the rule. For example, an AND route with age greater than 18 before one with age greater than 60 yields `[{ route: 1, earlier: 0, kind: "shadowed" }]`. Indices are zero-based. The analyzer never runs operators or edits the rule.

A contradiction has no possible matching input. A shadowed route is contained in an earlier route. Overlap means a pair can match together, even when both return the same payload. Inspect results before changing order. Unsupported marks an unanalyzed route. An empty list is not proof of completeness.

Use flat AND routes, independent field names with consistent spelling, finite numeric bounds on numeric fields and literal number, boolean or string equality. Numeric intervals use real-number semantics. Dynamic references, custom predicates, nested groups, OR and NONE are outside this analysis. It compares pairs, not unions of preceding routes. Run `bun run test:unit test/conflicts.spec.ts`.

## Phase 7a — Async operators

Extend AsyncOperatorStrategy and implement evaluateAsync. The registry uses the same metadata and validation as for synchronous operators.

```ts
import {
  AsyncOperatorStrategy,
  OperatorCategory,
  registerCustomOperator,
  type OperatorContext,
  type OperatorMetadata,
  type OperatorsType,
} from "@usex/rule-engine";

class Member extends AsyncOperatorStrategy {
  readonly metadata: OperatorMetadata = {
    name: "member" as OperatorsType,
    displayName: "Member",
    description: "Checks membership",
    category: OperatorCategory.COMPARISON,
    acceptedFieldTypes: ["string"],
    expectedValueType: "void",
    requiresValue: false,
    example: "member",
  };
  async evaluateAsync({ fieldValue }: OperatorContext) {
    return members.has(String(fieldValue));
  }
}
registerCustomOperator(Member);
```

Supply your own members service and register once at startup. Reference the metadata name as the constraint operator. Await RuleEngine.evaluate or trace. Direct Evaluator users can call evaluateAsync. Synchronous evaluation throws before starting asynchronous work. Only visited checks run, sequentially in input order. Return a boolean. Rejections propagate and stop the batch. Set timeouts in your service, keep credentials outside rules and disable result caching for changing external data. Run `bun run test:unit test/async.spec.ts`.

## Phase 7b — Dynamic facts

```ts
const engine = RuleEngine.getInstance({
  facts: { balance: async ({ accountId }) => ledger.balance(accountId) },
});
const rule = {
  conditions: {
    and: [
      { field: "@fact:balance", operator: Operators.GreaterThan, value: 0 },
    ],
  },
};
await engine.evaluate(rule, { accountId: "A1" });
```

Register trusted providers at singleton initialization or via configure with your complete configuration. Supply your own ledger service and authorize access inside the provider. The reserved field prefix @fact: names an exact provider. Only a visited comparison loads it. Providers receive the input after mutations and may return values or promises. Each input has its own memoized values, including undefined. Facts do not modify input or populate JSON path references. Unknown providers and service errors reject the run. Configuring facts bypasses result caching. Use trace with includeValues only where authorized. Test with `bun run test:unit test/facts.spec.ts`.

## Phase 9 — Decision explanations

```ts
import { explain, RuleEngine } from "@usex/rule-engine";
const trace = await RuleEngine.getInstance().trace(rule, input);
console.log(explain(trace));
```

The English report follows completion order, describes each visited comparison, explains the AND, OR or NONE result and identifies the selected route or fallback. A failed check can also mean operator validation failed. A match means a route was selected, regardless of what the payload represents. The report never reevaluates the rule or prints input values, payloads or messages. Field names and paths remain visible. Use text rendering for custom names. Verify with `bun run test:unit test/explain.spec.ts`.

## Phase 10 — Compile a rule

```ts
const decide = engine.compile(rule);
const first = await decide({ score: 18 });
const second = await decide({ score: 90 });
```

Compile validates a structured clone even in trust mode and throws on invalid structure. The runner reuses the ordered routes and a plan of group and leaf kinds. It does not evaluate generated JavaScript. Supply one input object per call. Results are cloned to isolate later evaluations. Use structured-cloneable JSON rules and outputs. The runner captures the fact provider map, applies current mutations and looks up operators at execution time. It bypasses result caching. Recompile after rule or configuration changes. Cloning and plan lookups have costs, so benchmark your workload. For diagnostics trace the same rule revision separately. Run `bun run test:unit test/compile.spec.ts`.

## Phase 16A — Priority

Pass `prioritize(rule, [10, 30, 30])` to the engine and visualizer. Provide one finite priority per top-level route. Higher values run first. Ties keep their previous order. The returned rule shares nested objects with the source and has an ordered conditions array. Trace paths refer to that array. Run `bun run test:unit test/policies.spec.ts` for this and subsequent policy helpers.

## Phase 16B — Decision strategies

Use `await decide(rule, input, strategy)` for a single input. The default "first" returns the first matching result. "all" returns every matching result in route order. "collect" returns only their values. Both return empty arrays on no match. Supply a function such as `result => result.value.points` for the highest finite rank, with ties resolved by order. First and best use the normal fallback. Exhaustive strategies execute every route once in the same mutation and fact context. No result cache is consulted.

## Phase 16C — Chaining

Use `await chainRules([eligibility, discount], input)`. From the second step, reference `$.previous.value`, `$.previous.isPassed` or `$.previous.message`. The original top-level fields remain available except the reserved previous key. A fallback continues the chain. An exception stops it. The result is an ordered array, empty for an empty chain. Each step is its own uncached engine run.

## Phase 16D — Local references

Use `expandRules({ conditions: { and: [{ $ref: "adult" }] } }, { adult: ageCheck })` before compiling, rendering or evaluating a rule. Definitions are local condition groups or constraints. Reference objects must have no siblings. Only rule nodes are traversed. Result and comparison values stay literal. Unknown names, cycles, invalid structures, more than 10,000 expanded nodes and depths over 100 reject. No network or filesystem lookup occurs.

## Phase 16E — Weighted scoring

Call `await scoreRules([{ rule: frequent, weight: 5 }, { rule: late, weight: -2 }], input)`. Each matched rule contributes its signed weight once regardless of result payload. Fallback contributes zero. Inspect score and the ordered contributions containing points and result. Empty lists score zero. Nonfinite weights or totals reject. Weights use JavaScript number arithmetic.

## Phase 16F — Event windows

Call `await evaluateWindow(rule, input, events, { now, duration: 60000, where: eligible })` with epoch milliseconds and events shaped as `{ at, data }`. It retains events in (now − duration, now] in supplied order. Optional where evaluates each event's data for a route match. Use `$.window.count` and `$.window.events` in the final rule. The window key is reserved. The return is an execution trace. Supply complete histories and deduplicate upstream. No events persist between calls.

## Phase 16G — Computed fields

Call `await evaluateComputed(rule, input, { gross: x => x.price * x.qty, net: x => x.computed.gross - x.discount })`. Reference `$.computed.net` inside the rule. Trusted application callbacks run in Object.entries order before engine mutations. Each receives prior fields in the reserved computed object. Callbacks can return promises and should treat nested inputs as read-only. Failures reject. The return is an execution trace. No expression strings execute.

## Phase 16H — Three-valued logic

Call `await engine.truth(rule, input)` to ask whether any route matches. True and false indicate a definite answer. Null means unknown. An undefined field or unresolved comparison reference makes a leaf unknown, even for an existence check. Explicit null values are passed to operators. False dominates AND, true dominates OR and NONE negates OR. A known answer short-circuits. Unknown never selects a payload. Decide how to handle it explicitly. Ordinary evaluate is unchanged. Run `bun run test:unit test/policies.spec.ts`.

## Phase 16I — Activation schedule

Call `await evaluateScheduled(rule, input, { enabled: true, start, end }, now)` with epoch milliseconds. The optional clock defaults to Date.now(). Start is inclusive, end exclusive and absent bounds are open. Invalid bounds throw synchronously. A disabled or inactive rule resolves to null without loading facts. Active rules return a trace including any fallback. This gates calls, it does not schedule background jobs.

For interactive debugging pass an async onStep callback to trace. Execution waits for it after each recorded step. Reject to stop before further checks. Parent group durations include waiting time. Run the trace tests to verify pause and cancellation.

Mutation cache keys use synchronous SHA-256 through js-sha256 in both browser and server bundles. The browser does not need a Node crypto shim. Run `bun run test:unit test/mutator.spec.ts` to verify in-flight deduplication.

## Phase 23A — Counterfactuals

Use `await counterfactual(rule, input)` for a single flat AND of safe integer comparisons on top-level fields. It intersects equality and order bounds per field, selects the closest valid integer and verifies the candidate with the current engine. Inspect changes (field, from, to), candidate and result. An already matching input needs no changes. Null indicates incompatible bounds or unsuccessful verification. Unsupported shapes throw. Use pure numeric rules without mutations. This targets a route match, not a particular business payload. Run the policy tests.

## Phase 23B — Historical debugging

Use `const snapshot = await engine.capture(rule, input)` on a trusted, structured-cloneable policy. The record contains start time in epoch milliseconds, the policy, original and mutated inputs, check results, resolved operands and original timing. Store it privately with the application version. Records may contain secrets. Avoid recording when data retention is prohibited.

Pass `snapshot.trace` to TraceReplay to inspect steps. Call `await engine.reconstruct(snapshot)` to run the decision traversal again using the saved check results, including time-sensitive and external checks. This avoids live services and clock reads by operators. Register the same operator names for validation. Reconstructed timings are not the historical timings. Mismatched paths and missing or surplus checks reject. Only accept trusted, unmodified records. This replays observations, not the implementation of historical services. Run `bun run test:unit test/facts.spec.ts`.

## Phase 23C — Conservative optimization

Use `const { rule: candidate, removed, findings } = optimizeRule(rule)` with plain immutable JSON input. This removes adjacent identical deterministic built-in numeric comparisons or primitive equality checks on simple fields in each AND, OR or NONE. Repeating the same pure Boolean does not change those gates. It preserves annotated checks, messages, self references, dynamic facts, custom operators and route order. Do not change the operator registry between optimization and execution. Findings describe potential further improvements and are not applied. The decision should agree, but paths and counts can change. Run the policy tests and regression suite before adopting a revision.

## Incremental evaluation

Create one session per policy and caller with `const update = engine.incremental(rule)`.
Pass a complete single input to `await update(input)` on each change. The normal trace
marks reused comparisons with `reused: true`. Both resolved operands must match.
Only built-in scalar equality and ordering checks without custom messages qualify.
Facts, mutations and other operators still run when reached. Each session retains the
latest eligible operand pair per visited path. Discard it to release data or change policy.

### Evaluation diagnostics

Use `const stop = observeEvaluations(event => { /* handle synchronously */ })` during development and call `stop()` on teardown. Start, complete and error events share an ID. The callback has trusted access to the original objects, including inputs, rules and outputs. Treat them as read-only, sanitize before retaining, and avoid reentering the engine. A cache hit has no steps. A batch has one steps array per evaluated input. Compiled plans, trace, capture, incremental, truth and matches are observed without rerunning operators. Truth uses three-valued logic and reports the result without a condition trace. No UI dependency is required. Run `bun run test:unit test/diagnostics.spec.ts`.

When a batch rejects during evaluation, the diagnostic error event includes the completed prefix in `result`. The final attempted row may have partial steps. The application promise still rejects with the original error.
