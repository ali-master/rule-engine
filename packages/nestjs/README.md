# Phase 11 — @usex/rule-engine-nestjs

Use Nest 11 with reflect-metadata and RxJS. Import RuleEngineModule into the controller module. It provides the shared RuleEngine instance and RuleGuard. Configure the engine at application startup.

```ts
import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { Operators } from "@usex/rule-engine";
import { RequireRule, RuleGuard, RulePipe } from "@usex/rule-engine-nestjs";

@Controller("orders")
@UseGuards(RuleGuard)
@RequireRule({
  conditions: {
    and: [{ field: "$.user.admin", operator: Operators.Equals, value: true }],
    result: { value: true },
  },
})
export class Orders {
  @Post()
  save(
    @Body(
      new RulePipe({
        conditions: {
          and: [{ field: "total", operator: Operators.GreaterThan, value: 0 }],
          result: { value: true },
        },
      }),
    )
    body: object,
  ) {
    return body;
  }
}
```

Authenticate before the guard and assign the authenticated principal to request.user. The HTTP guard exposes user, body, params and query as separate fields. Only attach trusted server-side policies. Handler metadata overrides controller metadata. Missing policies, non-HTTP contexts, fallback and non-true values deny access. The pipe evaluates a single body object directly and returns it unchanged or throws HTTP 400. Both use uncached traces. Provider failures propagate to Nest exception handling. Run `bun run test:unit` for Nest application-context and pipe tests, then `bun run build`.
