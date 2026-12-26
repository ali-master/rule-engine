# Phase 22 — @usex/rule-engine-react

Call `const { pending, trace, error } = useRule(rule, input)` inside a React component. Pass immutable, stable references via state or useMemo. New object literals each render will retrigger the effect. Each change clears the visible response until the latest evaluation settles. Unmount ignores late responses without cancelling external work. Use read-only operators and handle pending and error before inspecting trace.result. Effects run on the client.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
