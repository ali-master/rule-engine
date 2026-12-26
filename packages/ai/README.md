# Phase 13 — @usex/rule-engine-ai

Use on the server with Node 22+ and a Vercel AI SDK 7 LanguageModel supplied by your application. Build core first. Run `bun run test:types`, `bun run test:unit` and `bun run build` here. Tests use SDK mock responses without credentials or network calls.

## A. Draft a rule

```ts
import { draftRule } from "@usex/rule-engine-ai";
const draft = await draftRule(model, "Return true if age is greater than 17");
```

The request can use any language supported by the model. The provider must support JSON output. Empty requests, invalid JSON, validation failures and provider errors reject. Input is sent to your configured provider. Remove sensitive data first. Treat responses as untrusted drafts. Validate allowed fields, operators, complexity and business intent with human review before testing or publishing. Engine validation checks structure and does not guarantee semantic accuracy. No generated rule runs automatically.
