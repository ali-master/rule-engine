# Phase 22 — @usex/rule-engine-jsonlogic

Use `fromJsonLogic(expression)` and `toJsonLogic(rule)` for a single Boolean predicate. The contract is the pass flag on fully populated, consistently typed JSON data. Supported operations include nonempty and/or, unary ! with array arguments, strict equality and inequality against primitive literals and numeric ordering. Each comparison starts with a single var using a simple or dotted path. The second operand is a literal. For example `{">=":[{"var":"user.age"},18]}`.

Supply plain field names or $. paths in engine rules. Missing fields, coercion, loose equality, dynamic right operands, arrays of routes, messages, payloads and defaults are outside the contract. Reject unsupported conversions and compare behavior with your own examples. Tests exercise both engines.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
