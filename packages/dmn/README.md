# Phase 22 — @usex/rule-engine-dmn

Pass trusted DMN 1.3 XML text to `await importDmn(xml)`. See test/table.xml for the supported shape. One FIRST decision table, simple named inputs and one output are supported. Each input entry is a JSON string, finite number, boolean, numeric comparison or the wildcard hyphen. The output must be a scalar literal. A final all-wildcard row becomes the engine fallback. Test isPassed before consuming an unmatched result. Only the result value represents the DMN output. Do not rely on null handling, FEEL functions, external models, multiple decisions or type coercion. No full FEEL interpreter is included.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
