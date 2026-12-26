import { RuleEngine } from "@usex/rule-engine";
import type {
  RuleType,
  EvaluationResult,
  CriteriaObject,
} from "@usex/rule-engine";
export function serveWorker(scope: {
  postMessage: (data: unknown) => void;
  onmessage: ((event: MessageEvent) => void) | null;
}) {
  scope.onmessage = async ({ data }) => {
    try {
      scope.postMessage({
        result: await RuleEngine.getInstance().compile(data.rule)(data.input),
      });
    } catch (error) {
      scope.postMessage({ error: String(error) });
    }
  };
}
export function workerDecision(
  worker: Worker,
  rule: RuleType,
  input: CriteriaObject,
) {
  return new Promise<EvaluationResult>((resolve, reject) => {
    worker.onmessage = ({ data }) =>
      data?.result
        ? resolve(data.result)
        : reject(new Error(data?.error ?? "Invalid reply"));
    worker.onerror = (e) => reject(new Error(e.message));
    worker.onmessageerror = () => reject(new Error("Cannot deserialize reply"));
    worker.postMessage({ rule, input });
  }).finally(() => worker.terminate());
}
