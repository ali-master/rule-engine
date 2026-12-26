# Phase 14 — @usex/rule-engine-versions

A Node filesystem store for versioned JSON policies. Build core, then run `bun run build` and `bun run test:unit` here.

```ts
import { RuleVersions } from "@usex/rule-engine-versions";

const store = new RuleVersions("/var/lib/my-app/rules");
const first = await store.save("shipping", rule, 0);
const second = await store.save("shipping", editedRule, first);
const restored = await store.rollback("shipping", first, second);
const snapshot = await store.read("shipping", restored);
const versions = await store.history("shipping");
```

Choose a private application-owned directory on a local filesystem supporting hard links. Supply JSON-only rules and ids of 1–100 ASCII letters, digits, underscores or hyphens. Versions start at 1. History returns ascending numbers or an empty array. Missing snapshots reject. Reads and writes validate against registered operators, so initialize custom operators before opening the store.

Save requires the last version you read (zero for a new id). Competing writes use exclusive hard links to publish a completed file. A version conflict means re-read and resolve changes before retrying. Rollback appends a copy. No prior file is overwritten. Restrict access outside the library, protect the directory from external changes and back it up. Files are plain JSON. This is not a distributed store or a guarantee of persistence through power loss.
