import { Warning } from "./studio/Privacy";
import { useState } from "react";
import type { RuleType } from "@usex/rule-engine";
import type { Policy } from "./runtime";
import { json } from "./model";
import { Code } from "./Explorer";
const actions = [
  "Explain",
  "Suggest tests",
  "Simplify",
  "Find conflicts",
  "Ask",
] as const;
export interface AssistantRequest {
  action: (typeof actions)[number] | "Draft";
  rule: RuleType;
  question?: string;
}
export function Assistant({
  policy,
  ask,
}: {
  policy: Policy;
  ask: (request: AssistantRequest) => Promise<unknown>;
}) {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  async function send(action: AssistantRequest["action"]) {
    setBusy(true);
    setAnswer("");
    try {
      const output = await ask({
        action,
        rule: structuredClone(policy.rule),
        question: action === "Ask" ? question : undefined,
      });
      setAnswer(typeof output === "string" ? output : json(output));
    } catch {
      setAnswer("Request failed. Check your assistant provider.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>Assistant · {policy.name}</h2>
      <p>
        Each action sends this masked rule, including its literals, to your
        configured provider. Ask also sends your question. Review suggestions
        before use.
      </p>
      <Warning value={{ rule: policy.rule, question }} />
      <Code title="Review rule before sending" value={policy.rule} />
      <textarea
        aria-label="Question"
        placeholder="How can I reach the fallback?"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />
      <div className="tools">
        {actions.map((action) => (
          <button
            key={action}
            disabled={busy || (action === "Ask" && !question.trim())}
            onClick={() => send(action)}
          >
            {action}
          </button>
        ))}
      </div>
      <pre role="status">{busy ? "Waiting for provider…" : answer}</pre>
    </>
  );
}
