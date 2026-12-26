import {
  Module,
  Injectable,
  Inject,
  BadRequestException,
} from "@nestjs/common";
import type {
  PipeTransform,
  ExecutionContext,
  CanActivate,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";

export const RequireRule = Reflector.createDecorator<RuleType>();

@Injectable()
export class RuleGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(RuleEngine) private readonly engine: RuleEngine,
  ) {}
  async canActivate(context: ExecutionContext) {
    const rule = this.reflector.getAllAndOverride(RequireRule, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!rule || context.getType() !== "http") return false;
    const { user, body, params, query } = context.switchToHttp().getRequest();
    const result = await this.engine.trace(rule, { user, body, params, query });
    return result.result.isPassed && result.result.value === true;
  }
}

export class RulePipe implements PipeTransform {
  constructor(
    private readonly rule: RuleType,
    private readonly engine = RuleEngine.getInstance(),
  ) {}
  async transform(input: CriteriaObject) {
    if (!input || typeof input !== "object" || Array.isArray(input))
      throw new BadRequestException("Expected one object");
    const { result } = await this.engine.trace(this.rule, input);
    if (!result.isPassed || result.value !== true)
      throw new BadRequestException("Rule rejected input");
    return input;
  }
}

const createEngine = () => RuleEngine.getInstance();
@Module({
  providers: [{ provide: RuleEngine, useFactory: createEngine }, RuleGuard],
  exports: [RuleEngine, RuleGuard],
})
export class RuleEngineModule {}
