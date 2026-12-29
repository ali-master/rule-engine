import type { Observation } from "./diagnostics";
import { isComparison } from "./comparable";
import { ObjectDiscovery } from "@root/services/object-discovery";
import { operatorRegistry } from "@root/operators/registry";
import { ConditionTypes } from "@root/enums";
import { isStringOperator } from "@root/operators";
import type {
  RuleType,
  EvaluationResult,
  EngineResult,
  CriteriaObject,
  Criteria,
  Constraint,
  Condition,
} from "@root/types";
import type { OperatorContext } from "@root/operators/base";

export interface TraceStep {
  path: string;
  kind: "group" | "constraint" | "default";
  isPassed: boolean;
  durationMs: number;
  operator?: string;
  field?: string;
  reused?: boolean;
  actual?: unknown;
  expected?: unknown;
}

export interface ExecutionTrace<T = unknown> {
  result: EvaluationResult<T>;
  steps: TraceStep[];
}

export type StepHandler = (step: Readonly<TraceStep>) => Promise<void>;
interface RecordedCheck {
  path: string;
  operator: string;
  field: string;
  result: EvaluationResult;
}
export interface DecisionRecord {
  at: number;
  rule: RuleType;
  input: CriteriaObject;
  resolved: CriteriaObject;
  checks: RecordedCheck[];
  trace: ExecutionTrace;
}
export type ComparisonMemo = Map<
  string,
  { left: unknown; right: unknown; result: EvaluationResult }
>;
interface Recorder {
  observation?: Observation;
  memo?: ComparisonMemo;
  capture?: RecordedCheck[];
  playback?: RecordedCheck[];
  onStep?: StepHandler;
  steps: TraceStep[];
  includeValues: boolean;
  indexed: boolean;
}

// A single traversal supports synchronous callers and pauses only for asynchronous work.
export type FactProviders = Readonly<
  Record<string, (input: Readonly<CriteriaObject>) => unknown>
>;
type Traversal<T, R = EvaluationResult<T>> = Generator<
  string | (() => Promise<unknown>),
  R,
  unknown
>;
function syncResult<T>(run: Traversal<T>) {
  const step = run.next();
  if (!step.done)
    throw new TypeError(
      "Async operators require RuleEngine.evaluate or Evaluator.evaluateAsync",
    );
  return step.value;
}

async function asyncResult<T, R>(
  run: Traversal<T, R>,
  input: CriteriaObject,
  facts?: FactProviders,
  observation?: Observation,
) {
  let values: Map<string, unknown> | undefined;
  let step = run.next();
  while (!step.done) {
    const request = step.value;
    if (typeof request === "string") {
      if (
        !facts ||
        !Object.hasOwn(facts, request) ||
        typeof facts[request] !== "function"
      )
        throw new Error(`Unknown fact: ${request}`);
      values ??= new Map();
      if (!values.has(request)) {
        const started = observation ? performance.now() : 0;
        try {
          values.set(request, await facts[request](input));
        } finally {
          observation?.event.facts.push({
            name: request,
            offset: started - observation.start,
            durationMs: performance.now() - started,
            index: Math.max(0, observation.event.steps.length - 1),
          });
        }
      }
      step = run.next(values.get(request));
    } else step = run.next(await request());
  }
  return step.value;
}

export class Evaluator<T = any> {
  private plan?: Map<Condition<T> | Constraint, ConditionTypes | "constraint">;

  compile(rule: RuleType, facts?: FactProviders) {
    const plan = new Map<
      Condition<T> | Constraint,
      ConditionTypes | "constraint"
    >();
    const visit = (condition: Condition<T>) => {
      const gate = this.discovery.conditionType(condition);
      if (!gate) throw new TypeError("Invalid group");
      plan.set(condition, gate);
      for (const node of condition[gate]!) {
        if (this.discovery.isCondition(node)) visit(node);
        else plan.set(node, "constraint");
      }
    };
    const conditions = this.discovery.getConditions(rule);
    conditions.forEach(visit);
    const evaluator = new Evaluator<T>();
    evaluator.plan = plan;
    return (input: CriteriaObject, observation?: Observation) =>
      asyncResult(
        evaluator.evaluateRule(
          conditions,
          input,
          rule.default,
          observation?.record(rule),
        ),
        input,
        facts,
        observation,
      );
  }

  private isGroup(
    node: Condition<T> | Constraint,
    kind?: ConditionTypes | "constraint",
  ): node is Condition<T> {
    return kind ? kind !== "constraint" : this.discovery.isCondition(node);
  }
  private isLeaf(
    node: Condition<T> | Constraint,
    kind?: ConditionTypes | "constraint",
  ): node is Constraint {
    return kind ? kind === "constraint" : this.discovery.isConstraint(node);
  }
  private readonly discovery = new ObjectDiscovery<T>();

  /**
   * Evaluates a rule against a single criteria object and returns a single result.
   *
   * @param rule The rule to evaluate.
   * @param criteria The criteria object to evaluate the rule against.
   * @returns {EvaluationResult} The result of the rule evaluation.
   */
  evaluate(rule: RuleType, criteria: CriteriaObject<T>): EvaluationResult<T>;

  /**
   * Evaluates a rule against an array of criteria and returns an array of results.
   *
   * @param rule The rule to evaluate.
   * @param criteria The array of criteria to evaluate the rule against.
   * @returns {Array<EvaluationResult>} An array of rule evaluation results.
   */
  evaluate(rule: RuleType, criteria: Array<T>): Array<EvaluationResult<T>>;

  /**
   * Evaluates a rule against a set of criteria and returns the result.
   * If the criteria is an array (indicating multiple criteria to test),
   * the rule will be evaluated against each item in the array and
   * an array of results will be returned.
   *
   * @param rule The rule to evaluate.
   * @param criteria The criteria to evaluate the rule against.
   * @returns {EvaluationResult} The result of the rule evaluation.
   */
  evaluate(
    rule: RuleType,
    criteria: Criteria,
  ): EvaluationResult<T> | Array<EvaluationResult<T>> {
    // Cater for the case where the condition property is not an array.
    const conditions = this.discovery.getConditions(rule);

    if (Array.isArray(criteria)) {
      const result: Array<EvaluationResult<T>> = [];
      for (const $criteria of criteria) {
        result.push(
          syncResult(this.evaluateRule(conditions, $criteria, rule?.default)),
        );
      }

      return result;
    }

    return syncResult(this.evaluateRule(conditions, criteria, rule?.default));
  }

  async evaluateAsync(
    rule: RuleType,
    criteria: Criteria,
    facts?: FactProviders,
    observation?: Observation,
  ) {
    const conditions = this.discovery.getConditions(rule);
    const run = (input: CriteriaObject) =>
      asyncResult(
        this.evaluateRule(
          conditions,
          input,
          rule.default,
          observation?.record(rule),
        ),
        input,
        facts,
        observation,
      );
    if (!Array.isArray(criteria)) return run(criteria);
    const results: EvaluationResult<T>[] = [];
    if (observation) observation.event.result = results;
    for (const input of criteria) results.push(await run(input));
    return results;
  }

  truth(
    rule: RuleType,
    input: CriteriaObject,
    facts?: FactProviders,
    observation?: Observation,
  ) {
    return asyncResult(
      this.truthNode({ or: this.discovery.getConditions(rule) }, input),
      input,
      facts,
      observation,
    );
  }

  private *truthNode(
    node: Condition | Constraint,
    input: CriteriaObject,
  ): Traversal<T, boolean | null> {
    if (this.discovery.isConstraint(node)) {
      const field = node.field.startsWith("@fact:")
        ? yield node.field.slice(6)
        : this.discovery.resolveProperty(node.field, input);
      const expected = this.resolveConstraintValue(node.value, input);
      if (
        field === undefined ||
        (node.value !== undefined && expected === undefined) ||
        (Array.isArray(expected) && expected.includes(undefined))
      )
        return null;
      return (yield* this.runOperator(node, input, field, expected)).isPassed;
    }
    const gate = this.discovery.conditionType(node)!;
    let unknown = false;
    for (const child of node[gate]!) {
      const value = yield* this.truthNode(child, input);
      if (value === null) {
        unknown = true;
        continue;
      }
      if (gate === ConditionTypes.AND && !value) return false;
      if (gate !== ConditionTypes.AND && value)
        return gate === ConditionTypes.OR;
    }
    return unknown ? null : gate !== ConditionTypes.OR;
  }

  async matches(
    rule: RuleType,
    criteria: CriteriaObject,
    facts?: FactProviders,
    observation?: Observation,
  ) {
    const matches: EvaluationResult<T>[] = [];
    const fallback = await asyncResult(
      this.evaluateRule(
        this.discovery.getConditions(rule),
        criteria,
        rule.default,
        observation?.record(rule),
        matches,
      ),
      criteria,
      facts,
      observation,
    );
    return { matches, fallback };
  }

  async reconstruct(record: DecisionRecord) {
    const { rule, resolved, checks } = structuredClone(record);
    const steps: TraceStep[] = [];
    const result = await asyncResult(
      this.evaluateRule(
        this.discovery.getConditions(rule),
        resolved,
        rule.default,
        {
          steps,
          indexed: Array.isArray(rule.conditions),
          includeValues: false,
          playback: checks.reverse(),
        },
      ),
      resolved,
    );
    if (checks.length) throw new Error("Unused recorded checks");
    return { result, steps };
  }

  async trace(
    rule: RuleType,
    criteria: CriteriaObject,
    includeValues = false,
    facts?: FactProviders,
    onStep?: StepHandler,
    capture?: RecordedCheck[],
    memo?: ComparisonMemo,
    observation?: Observation,
  ): Promise<ExecutionTrace<T>> {
    const steps: TraceStep[] = [];
    observation?.record(rule, steps);
    const result = await asyncResult(
      this.evaluateRule(
        this.discovery.getConditions(rule),
        criteria,
        rule.default,
        {
          steps,
          includeValues,
          observation,
          onStep,
          capture,
          memo,
          indexed: Array.isArray(rule.conditions),
        },
      ),
      criteria,
      facts,
      observation,
    );
    return { result, steps };
  }

  /**
   * Evaluates a rule against a set of criteria and returns the result.
   * If no conditions pass, the default result is returned.
   * If no default result is provided, false is returned.
   *
   * @param conditions The conditions to evaluate.
   * @param criteria The criteria to evaluate the conditions against.
   * @param defaultResult The default result to return if no conditions pass.
   * @returns {EvaluationResult} The result of the rule evaluation.
   */
  private *evaluateRule(
    conditions: Array<Condition<T>>,
    criteria: Criteria,
    defaultResult?: EngineResult<T>,
    trace?: Recorder,
    matches?: EvaluationResult<T>[],
  ): Traversal<T> {
    // We should evaluate all conditions and return the result
    // of the first condition that passes.
    let lastErrorMessage: string | undefined;

    let index = 0;
    for (const condition of conditions) {
      const path = trace?.indexed ? `$.conditions[${index++}]` : "$.conditions";
      const evaluationResult = yield* this.evaluateCondition(
        condition,
        criteria,
        trace,
        path,
      );
      if (evaluationResult.isPassed) {
        const message = (condition?.result as EvaluationResult)?.message;
        const match = this.mutateResultMessage(
          {
            value: evaluationResult.value,
            isPassed: evaluationResult.isPassed,
            message,
          },
          criteria,
          true,
        );
        if (!matches) return match;
        matches.push(match);
        continue;
      }
      // Don't return early on validation errors - continue evaluating other conditions
      // Store the last error message to return if no conditions pass
      if (evaluationResult.message) {
        lastErrorMessage = evaluationResult.message;
      }
    }

    trace?.steps.push({
      kind: "default",
      path: "$.default",
      isPassed: false,
      durationMs: 0,
    });
    if (trace?.onStep) yield () => trace.onStep!(trace.steps.at(-1)!);
    const message =
      lastErrorMessage || (defaultResult as EvaluationResult)?.message;
    // If no conditions pass, we should return the default result of
    // the rule or false if no default result is provided.
    return this.mutateResultMessage(
      {
        value: defaultResult?.value as T,
        isPassed: false,
        message,
      },
      criteria,
      false,
    );
  }

  /**
   * Evaluates a condition against a set of criteria and returns the result.
   * Uses recursion to evaluate nested conditions.
   * @param condition The condition to evaluate.
   * @param criteria The criteria to evaluate the condition against.
   */
  private *evaluateCondition(
    condition: Condition<T>,
    criteria: Criteria,
    trace: Recorder | undefined,
    path: string,
  ): Traversal<T> {
    const start = trace ? performance.now() : 0;
    // The condition must have an 'any' or 'all' property.
    const conditionType =
      (this.plan?.get(condition) as ConditionTypes | undefined) ??
      this.discovery.conditionType(condition);
    if (!conditionType) {
      return {
        value: false as T,
        isPassed: false,
        message: `Invalid condition type. Please provide a valid condition type. The condition type is case-sensitive.`,
      };
    }

    // If the type is 'and' or 'none', we should set the initial
    // result to true, otherwise we should set it to false.
    let isPassed = [ConditionTypes.AND, ConditionTypes.NONE].includes(
      conditionType,
    );
    // The result of the condition evaluation.
    // Defaults to the initial value.
    // This is used to store the result of the condition evaluation.
    let value = isPassed as T;
    // The result message. Defaults to an empty string. This is used to store the result message.
    let message: string | undefined;

    // Check each node in the condition.
    let index = 0;
    processLoop: for (const node of condition[conditionType]!) {
      const childPath = trace ? `${path}.${conditionType}[${index++}]` : "";
      const kind = this.plan?.get(node);
      const isCondition = this.isGroup(node, kind);
      const isConstraint = this.isLeaf(node, kind);
      value = isCondition
        ? (node.result?.value as T)
        : (condition.result?.value as T);

      // Process the node based on its type.
      // If the node is a condition, we should evaluate it.
      // If it is a constraint, we should check it.
      switch (conditionType) {
        // If the condition type is 'or', we should return true if any of the conditions pass.
        case ConditionTypes.OR: {
          if (isCondition) {
            const evaluation = yield* this.evaluateCondition(
              node,
              criteria,
              trace,
              childPath,
            );
            isPassed ||= evaluation.isPassed;
          }
          if (isConstraint) {
            const evaluation = yield* this.evaluateConstraint(
              node,
              criteria,
              trace,
              childPath,
            );
            isPassed ||= evaluation.isPassed;

            if (!evaluation.isPassed) {
              message = evaluation.message;
            } else {
              break processLoop;
            }
          }
          break;
        }
        // If the condition type is 'and', we should return true if all the conditions pass.
        case ConditionTypes.AND: {
          if (isCondition) {
            const evaluation = yield* this.evaluateCondition(
              node,
              criteria,
              trace,
              childPath,
            );
            isPassed &&= evaluation.isPassed;

            if (!evaluation.isPassed && evaluation.message) {
              message = evaluation.message;

              break processLoop;
            }
          }
          if (isConstraint) {
            const evaluation = yield* this.evaluateConstraint(
              node,
              criteria,
              trace,
              childPath,
            );
            isPassed &&= evaluation.isPassed;

            if (!evaluation.isPassed) {
              message = evaluation.message;

              break processLoop;
            }
          }
          break;
        }
        // If the condition type is 'none', we should return true if none of the conditions pass.
        case ConditionTypes.NONE: {
          if (isCondition) {
            const evaluation = yield* this.evaluateCondition(
              node,
              criteria,
              trace,
              childPath,
            );
            isPassed &&= !evaluation.isPassed;
          }
          if (isConstraint) {
            const evaluation = yield* this.evaluateConstraint(
              node,
              criteria,
              trace,
              childPath,
            );
            isPassed &&= !evaluation.isPassed;

            if (!evaluation.isPassed) {
              message = evaluation.message;
            }
          }
          break;
        }
      }
    }

    trace?.steps.push({
      kind: "group",
      path,
      operator: conditionType,
      isPassed,
      durationMs: performance.now() - start,
    });
    if (trace?.onStep) yield () => trace.onStep!(trace.steps.at(-1)!);
    return {
      message,
      value,
      isPassed,
    };
  }

  /**
   * Checks a constraint against a set of criteria and returns true whenever the constraint passes. Otherwise, false is returned.
   * Uses the Strategy pattern to evaluate operators.
   *
   * @param constraint The constraint to evaluate.
   * @param criteria The criteria to evaluate the constraint with.
   */
  private *evaluateConstraint(
    constraint: Constraint,
    criteria: Criteria,
    trace: Recorder | undefined,
    path: string,
  ): Traversal<T> {
    const start = trace ? performance.now() : 0;
    if (trace?.playback) {
      const check = trace.playback.pop();
      if (
        !check ||
        check.path !== path ||
        check.operator !== constraint.operator ||
        check.field !== constraint.field ||
        typeof check.result?.isPassed !== "boolean"
      )
        throw new Error("Mismatched recorded check");
      trace.steps.push({
        kind: "constraint",
        path,
        operator: check.operator,
        field: check.field,
        isPassed: check.result.isPassed,
        durationMs: 0,
      });
      return check.result;
    }
    const event = trace?.observation?.event;
    if (event)
      event.checking = {
        path,
        field: constraint.field,
        operator: constraint.operator,
        expectedType: typeof constraint.value,
      };
    // Resolve field value
    const fieldValue = constraint.field.startsWith("@fact:")
      ? yield constraint.field.slice(6)
      : this.discovery.resolveProperty(constraint.field, criteria as any);

    if (event?.checking) event.checking.actualType = typeof fieldValue;
    // Resolve constraint value (handle self-references)
    const constraintValue = this.resolveConstraintValue(
      constraint.value,
      criteria,
    );

    const memo =
      trace?.memo &&
      !constraint.message &&
      !constraint.field.startsWith("@fact:") &&
      [fieldValue, constraintValue].every((v) =>
        ["string", "number", "boolean"].includes(typeof v),
      ) &&
      isComparison(constraint.operator)
        ? trace.memo
        : undefined;
    const hit = memo?.get(path);
    const reused =
      hit &&
      Object.is(hit.left, fieldValue) &&
      Object.is(hit.right, constraintValue);
    const result = reused
      ? ({ ...hit.result } as EvaluationResult<T>)
      : yield* this.runOperator(
          constraint,
          criteria,
          fieldValue,
          constraintValue,
        );
    if (memo && !reused)
      memo.set(path, {
        left: fieldValue,
        right: constraintValue,
        result: { ...result },
      });
    trace?.capture?.push(
      structuredClone({
        path,
        operator: constraint.operator,
        field: constraint.field,
        result,
      }),
    );
    trace?.steps.push({
      kind: "constraint",
      path,
      operator: constraint.operator,
      field: constraint.field,
      isPassed: result.isPassed,
      durationMs: performance.now() - start,
      ...(reused ? { reused: true } : {}),
      ...(trace.includeValues
        ? { actual: fieldValue, expected: constraintValue }
        : {}),
    });
    if (trace?.onStep) yield () => trace.onStep!(trace.steps.at(-1)!);
    if (event) delete event.checking;
    return result;
  }

  private *runOperator(
    constraint: Constraint,
    criteria: Criteria,
    fieldValue: OperatorContext["fieldValue"],
    constraintValue: OperatorContext["constraintValue"],
  ): Traversal<T> {
    // Get operator strategy from registry
    const operatorStrategy = operatorRegistry.get(constraint.operator);
    if (!operatorStrategy) {
      return {
        value: false as T,
        isPassed: false,
        message: `Invalid operator: ${constraint.operator}. Please provide a valid operator. The operator is case-sensitive.`,
      };
    }

    // Create operator context
    const context: OperatorContext = {
      fieldValue,
      constraintValue,
      criteria,
      fieldPath: constraint.field,
    };

    // Validate inputs
    const validation = operatorStrategy.validate(context);
    if (!validation.isValid) {
      return {
        value: false as T,
        isPassed: false,
        message:
          validation.error ||
          `Validation failed for operator: ${constraint.operator}`,
      };
    }

    // Evaluate operator
    const evaluated = operatorStrategy.evaluateAsync
      ? yield () => operatorStrategy.evaluateAsync!(context)
      : operatorStrategy.evaluate(context);
    if (typeof evaluated !== "boolean")
      throw new TypeError("Expected a boolean operator result");
    let isPassed: boolean = evaluated;
    if (!operatorStrategy.metadata.requiresValue && constraintValue === false)
      isPassed = !isPassed;
    const value = isPassed as T;

    // Format message if provided
    let formattedMessage: string | undefined;
    if (constraint.message) {
      formattedMessage = operatorStrategy.formatMessage
        ? operatorStrategy.formatMessage(constraint.message, context)
        : constraint.message;

      formattedMessage = this.mutateResultMessage(
        {
          value,
          isPassed,
          message: formattedMessage,
        },
        {
          ...criteria,
          self: {
            value: constraint.value,
            input: fieldValue,
          },
        },
        isPassed,
      ).message;
    }

    return {
      value,
      isPassed,
      message: formattedMessage,
    };
  }

  /**
   * Resolves constraint value, handling self-references
   */
  private resolveConstraintValue(value: any, criteria: Criteria): any {
    if (Array.isArray(value)) {
      return value.map((x) =>
        typeof x === "string" && x.includes("$.")
          ? this.discovery.resolveProperty(x, criteria as any)
          : x,
      );
    }

    if (typeof value === "string" && value.includes("$.")) {
      return this.discovery.resolveProperty(value, criteria as any);
    }

    return value;
  }

  /**
   * Mutates the result message by resolving any text path expressions.
   * If the result is falsy, the default value is returned.
   * If the result does not have a message property, the result is returned as is.
   * The criteria object is used to resolve the text path expressions.
   * The result is mutated in place.
   *
   * @param payload The result to mutate.
   * @param criteria The criteria object to resolve the text path expressions.
   * @param defaultValue The default value to return if the result is falsy.
   * @returns The mutated result.
   * @example
   * ```typescript
   * const result = {
   *  result: false,
   *  message: "Password is valid and contains username($.username), name($.name) and family($.family)",
   * };
   * const criteria = {
   *  username: "johndoe",
   *  name: "john",
   *  family: "doe",
   * };
   * const resolvedResult = evaluator.mutateResultMessage(result, criteria);
   * console.log(resolvedResult); // { result: false, message: "Password is valid and contains username(john-doe), name(john) and family(doe)" }
   * ```
   */
  mutateResultMessage(
    payload: EvaluationResult<T>,
    criteria: Criteria,
    defaultValue: boolean,
  ): EvaluationResult<T> {
    if (
      payload?.message &&
      isStringOperator(payload.message) &&
      payload.message.includes("$.")
    ) {
      return {
        isPassed: payload.isPassed,
        value: (payload.value ?? defaultValue) as T,
        message: this.discovery.resolveTextPathExpressions(
          payload.message!,
          criteria as any,
        ),
      };
    }

    return Object.assign(
      {},
      {
        isPassed: payload.isPassed,
        value: (payload.value ?? defaultValue) as T,
        message: payload.message,
      },
    );
  }
}
