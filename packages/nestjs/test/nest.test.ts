import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { ExecutionContext } from "@nestjs/common";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { it, expect } from "vitest";
import { RulePipe, RuleGuard, RuleEngineModule, RequireRule } from "../src";
const rule = {
  conditions: {
    and: [{ field: "$.user.admin", operator: Operators.Equals, value: true }],
    result: { value: true },
  },
  default: { value: true },
};
it("resolves providers in Nest and rejects missing metadata, fallback and explicit denial", async () => {
  const app = await NestFactory.createApplicationContext(RuleEngineModule, {
    logger: false,
  });
  try {
    const guard = app.get(RuleGuard);
    expect(app.get(RuleEngine)).toBe(RuleEngine.getInstance());
    class Route {}
    const request = { user: { admin: false } };
    const ctx = {
      getType: () => "http",
      getHandler: () => Route,
      getClass: () => Route,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    expect(await guard.canActivate(ctx)).toBe(false);
    RequireRule(rule)(Route);
    expect(await guard.canActivate(ctx)).toBe(false);
    request.user.admin = true;
    expect(await guard.canActivate(ctx)).toBe(true);
    RequireRule({
      conditions: { ...rule.conditions, result: { value: false } },
    })(Route);
    expect(await guard.canActivate(ctx)).toBe(false);
  } finally {
    await app.close();
  }
});
it("passes through the original valid object only", async () => {
  const pipe = new RulePipe(rule);
  const data = { user: { admin: true } };
  expect(await pipe.transform(data)).toBe(data);
  await expect(pipe.transform({ user: { admin: false } })).rejects.toThrow(
    "Rule rejected",
  );
  await expect(pipe.transform([])).rejects.toThrow("Expected one object");
});
