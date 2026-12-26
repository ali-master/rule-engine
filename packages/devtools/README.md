# Phase 22 — @usex/rule-engine-devtools

Import @usex/rule-engine-visualizer/styles once. Render `<RuleDevtools rule={rule} input={input} traces={history} />` in a React development screen. Pass a bounded list of completed traces for one revision in chronological order. Inspect the latest result, replay it, switch between timing, statistics and coverage or start the interactive debugger. Empty history still allows live debugging. Only use trusted inputs and keep this panel out of public production screens.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
