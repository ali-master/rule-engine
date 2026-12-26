# Phase 22 — @usex/rule-engine-vue

Call `const { pending, trace, error, stop } = useRule(ruleRef, inputRef)` in Vue setup. The first three results are refs. The watcher runs immediately and tracks reactive changes. Replace whole values when using shallowRef. Old results are ignored when the watcher changes or stops. Call stop when using the composable outside component setup. Inspect trace.value.result after success. Avoid operators with side effects.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
