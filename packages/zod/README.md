# Phase 22 — @usex/rule-engine-zod

Use `ruleSchema.safeParse(json)` to check a policy. Register a field schema once at startup with `const rule = fromZod("age", "age", z.number().min(18))`. The resulting JSON references a named async operator. Re-register it in each runtime. Duplicate names reject. Arbitrary Zod refinements remain in application code. Only parse success is used, transformed values are discarded.

For the other direction call `await toZod(rule).safeParseAsync(input)`. It accepts a record when the policy matches and explicitly returns true. Fallback rejects. Provider exceptions propagate. Use Zod 4 and asynchronous parsing.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
