import React, { useState } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

interface Answer {
  answer: string;
  draft?: RuleType;
}
export function RuleAssistant({
  rule,
  ask,
  onApply,
}: {
  rule: RuleType;
  ask: (rule: RuleType, question: string) => Promise<Answer>;
  onApply: (rule: RuleType) => void;
}): React.JSX.Element {
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [reply, setReply] = useState<Answer & { source: RuleType }>();
  const latest = reply?.source === rule ? reply : undefined;
  async function submit() {
    setPending(true);
    setReply(undefined);
    try {
      const response = await ask(rule, question);
      if (
        typeof response.answer !== "string" ||
        (response.draft !== undefined &&
          !RuleEngine.validate(response.draft).isValid)
      )
        throw new Error("Invalid response");
      setReply({ ...response, source: rule });
    } catch {
      setReply({ source: rule, answer: "Unable to get a valid response." });
    } finally {
      setPending(false);
    }
  }
  return (
    <section aria-label="Rule assistant">
      <Textarea
        aria-label="Question"
        disabled={pending}
        value={question}
        onChange={(event) => {
          setQuestion(event.target.value);
          setReply(undefined);
        }}
      />
      <Button
        type="button"
        disabled={pending || !question.trim()}
        onClick={submit}
      >
        {pending ? "Asking…" : "Ask assistant"}
      </Button>
      <p role="status">{latest?.answer}</p>
      {latest?.draft && (
        <>
          <pre>{JSON.stringify(latest.draft, null, 2)}</pre>
          <Button
            type="button"
            onClick={() => {
              onApply(latest.draft!);
              setReply(undefined);
            }}
          >
            Apply draft
          </Button>
        </>
      )}
    </section>
  );
}
