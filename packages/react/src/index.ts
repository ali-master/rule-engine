import { useState, useEffect } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  ExecutionTrace,
  CriteriaObject,
} from "@usex/rule-engine";
export function useRule(rule: RuleType, input: CriteriaObject) {
  const [state, setState] = useState<{
    rule: RuleType;
    input: CriteriaObject;
    trace?: ExecutionTrace;
    error?: unknown;
  }>();
  useEffect(() => {
    let active = true;
    RuleEngine.getInstance()
      .trace(rule, input)
      .then(
        (trace) => {
          if (active) setState({ rule, input, trace });
        },
        (error) => {
          if (active) setState({ rule, input, error });
        },
      );
    return () => {
      active = false;
    };
  }, [rule, input]);
  return state?.rule === rule && state.input === input
    ? { pending: false, trace: state.trace, error: state.error }
    : { pending: true, trace: undefined, error: undefined };
}
