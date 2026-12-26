# Phase 22 — @usex/rule-engine-cli

Run the local CLI with Node 22+ and trusted JSON files. After installation the binary name is rule-engine.

```sh
node dist/bin.js validate rule.json
node dist/bin.js run rule.json input.json
node dist/bin.js test rule.json cases.json
node dist/bin.js bench rule.json input.json 1000
```

Run accepts a single input or batch. Test expects an array of named scenarios from the testing package. Benchmark counts sequential evaluation calls including validation, excluding file reads. Iterations range from 1 to 1,000,000. Output is JSON. Exit 0 means success, 1 means invalid validation or failed assertions and 2 means invocation or execution failure. A false business decision is successful execution. Keep output out of public logs.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
