import { useState, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { RuleBuilder, createRuleStore } from "@usex/rule-engine-builder";
import type { RuleType } from "@usex/rule-engine";
import styles from "@usex/rule-engine-builder/styles?inline";
export default function Builder({
  rule,
  apply,
}: {
  rule: RuleType;
  apply: (value: RuleType) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<ShadowRoot>();
  const [store] = useState(() => {
    const s = createRuleStore();
    s.getState().resetRule(structuredClone(rule));
    return s;
  });
  useLayoutEffect(() => {
    const el = hostRef.current!;
    setRoot(el.shadowRoot ?? el.attachShadow({ mode: "open" }));
  }, []);
  return (
    <>
      <button onClick={() => apply(store.getState().rule)}>
        Apply to draft
      </button>
      <div ref={hostRef} />
      {root &&
        createPortal(
          <>
            <style>{styles}</style>
            <RuleBuilder
              store={store}
              defaultTheme="dark"
              testCases={[]}
              fields={[]}
              showViewer={false}
            />
          </>,
          root,
        )}
    </>
  );
}
