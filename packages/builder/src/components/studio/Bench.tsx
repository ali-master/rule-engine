import { useState, useRef } from "react";
import {
  X,
  Timer,
  RotateCcw,
  Play,
  FlaskConical,
  FileUp,
  Copy,
  CircleX,
  CircleCheck,
  Check,
  Braces,
  ArrowUpRight,
  AlignLeft,
} from "lucide-react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, ExecutionTrace } from "@usex/rule-engine";
import { useLabels } from "../BuilderLocale";
import { fieldKey, Choice } from "./fields";
import type { RuleBuilderProps } from "../../types";
export const pretty = (value: unknown) => JSON.stringify(value, null, 2);
export function problem(error: unknown) {
  return error instanceof Error
    ? error.message
    : ((error as { error?: { message?: string } })?.error?.message ??
        "Evaluation failed");
}
export function JsonPad({
  text,
  onChange,
  label,
  readOnly = false,
}: {
  text: string;
  onChange: (text: string) => void;
  label: string;
  readOnly?: boolean;
}) {
  const layerRef = useRef<HTMLPreElement>(null);
  const lines = text.split("\n");
  return (
    <div className="rb-code">
      <pre ref={layerRef} aria-hidden="true">
        {lines.map((line, i) => (
          <span className="rb-line" key={i}>
            <i>{i + 1}</i>
            {line
              .split(/("(?:[^"\\]|\\.)*"|true|false|null|-?\d+(?:\.\d+)?)/g)
              .map((token, j) =>
                j % 2 ? (
                  <b
                    className={
                      !token.startsWith('"')
                        ? "number"
                        : line.includes(`${token}:`)
                          ? "key"
                          : "string"
                    }
                    key={j}
                  >
                    {token}
                  </b>
                ) : (
                  token
                ),
              )}
            {"\n"}
          </span>
        ))}
      </pre>
      <textarea
        autoComplete="off"
        value={text}
        readOnly={readOnly}
        aria-label={label}
        wrap="off"
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        onChange={(e) => onChange(e.target.value)}
        onScroll={(e) => {
          if (layerRef.current)
            layerRef.current.style.transform = `translate(${-e.currentTarget.scrollLeft}px,${-e.currentTarget.scrollTop}px)`;
        }}
      />
    </div>
  );
}
function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      setStatus("Select and copy manually");
    }
  }
  return (
    <button
      type="button"
      className="rb-tool"
      title={status || "Copy JSON"}
      aria-label="Copy JSON"
      onClick={copy}
      onBlur={() => setStatus("")}
    >
      {status === "Copied" ? <Check /> : <Copy />}
      <span role="status" className="sr-only">
        {status}
      </span>
    </button>
  );
}
export function Source({
  visible,
  rule,
  commit,
  readOnly,
  importable,
}: {
  visible: boolean;
  rule: RuleType;
  commit: (rule: RuleType, action: string) => void;
  readOnly: boolean;
  importable: boolean;
}) {
  const t = useLabels();
  const source = visible ? pretty(rule) : "";
  const [draft, setDraft] = useState<{ rule: RuleType; text: string }>();
  const text = draft?.text ?? source;
  const changed = source !== text;
  const [error, setError] = useState("");
  if (!visible) return null;
  function edit(value: string) {
    setError("");
    setDraft({ rule: draft?.rule ?? rule, text: value });
  }
  function apply() {
    try {
      if (draft && draft.rule !== rule)
        throw new Error("The rule changed. Reset the editor before applying.");
      const value = JSON.parse(text);
      if (!value || Array.isArray(value) || typeof value !== "object")
        throw new Error("Expected a rule object");
      const valid = RuleEngine.validate(value);
      if (!valid.isValid)
        throw new Error(valid.error?.message ?? "Invalid rule");
      commit(value, "Apply JSON");
      setDraft(undefined);
      setError("");
    } catch (err) {
      setError(problem(err));
    }
  }
  return (
    <div className="rb-source">
      <div className="rb-section">
        <Braces />
        <h2>{t("Rule JSON")}</h2>
        <CopyButton text={text} />
        {!readOnly && importable && (
          <label className="rb-file">
            <FileUp />
            {t("Import")}
            <input
              autoComplete="off"
              type="file"
              accept=".json,application/json"
              aria-label="Import rule file"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                e.target.value = "";
                try {
                  edit(await file.text());
                } catch (err) {
                  setError(problem(err));
                }
              }}
            />
          </label>
        )}
      </div>
      <JsonPad
        label={t("Rule JSON")}
        text={text}
        onChange={edit}
        readOnly={readOnly}
      />
      {!readOnly && (
        <footer>
          <span role="alert">{error}</span>
          <button
            type="button"
            className="rb-outline"
            disabled={!changed && !error}
            onClick={() => {
              setDraft(undefined);
              setError("");
            }}
          >
            {t("Reset")}
          </button>
          <button
            type="button"
            className="rb-primary"
            disabled={!changed}
            onClick={apply}
          >
            {t("Apply JSON")}
          </button>
        </footer>
      )}
    </div>
  );
}
export interface Run {
  rule: RuleType;
  input: string;
  trace?: ExecutionTrace;
  error?: string;
}
export function Bench({
  cases,
  input,
  setInput,
  run,
  pending,
  validationError,
  onRun,
  inspect,
  onClose,
}: {
  onClose: () => void;
  cases: RuleBuilderProps["testCases"];
  input: string;
  setInput: (text: string) => void;
  run?: Run;
  pending: boolean;
  validationError?: string;
  onRun: () => void;
  inspect: (path: string) => void;
}) {
  const [selected, setSelected] = useState(0);
  const t = useLabels();
  const sample = pretty(cases?.[selected]?.input ?? {});
  const [error, setError] = useState("");
  const trace = run?.trace;
  const checks = trace?.steps.filter((s) => s.kind === "constraint") ?? [];
  const passed = trace?.result.isPassed;
  const time = trace?.steps
    .filter(
      (s) => s.kind === "group" && /^\$\.conditions(\[\d+\])?$/.test(s.path),
    )
    .reduce((sum, s) => sum + s.durationMs, 0);
  function edit(text: string) {
    setInput(text);
    setError("");
  }
  return (
    <aside className="rb-bench" aria-label={t("Test bench")}>
      <div className="rb-section">
        <FlaskConical />
        <h2>{t("Test bench")}</h2>
        <button
          className="rb-tool"
          type="button"
          title={t("Reset test input")}
          aria-label={t("Reset test input")}
          onClick={() => edit(sample)}
        >
          <RotateCcw />
        </button>
        <button
          type="button"
          className="rb-tool rb-test-toggle"
          aria-label={t("Close test bench")}
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      <div className="rb-bench-body">
        {!!cases?.length && (
          <Choice
            label={t("Test case")}
            value={String(selected)}
            onChange={(n) => {
              setSelected(Number(n));
              edit(pretty(cases[Number(n)].input));
            }}
          >
            {cases.map((c, i) => (
              <option value={i} key={i}>
                {c.name}
              </option>
            ))}
          </Choice>
        )}
        <div className="rb-codebox">
          <div className="rb-section">
            <Braces />
            {t("Input JSON")}
            <button
              className="rb-tool"
              type="button"
              title={t("Format input")}
              aria-label={t("Format input")}
              onClick={() => {
                try {
                  edit(pretty(JSON.parse(input)));
                } catch (err) {
                  setError(problem(err));
                }
              }}
            >
              <AlignLeft />
            </button>
            <CopyButton text={input} />
          </div>
          <JsonPad label={t("Input JSON")} text={input} onChange={edit} />
        </div>
        {(error || run?.error) && <p role="alert">{error || run?.error}</p>}
        <div className="rb-section rb-output-title">
          <h3>{t("Result")}</h3>
          {time !== undefined && (
            <span>
              <Timer />
              {time.toFixed(2)} ms
            </span>
          )}
        </div>
        {trace ? (
          <>
            <div
              className={`rb-outcome${passed ? "" : " fallback"}`}
              role="status"
            >
              <div>
                {passed ? <CircleCheck /> : <CircleX />}
                {t(passed ? "Passed" : "Fallback")}
              </div>
              <strong>{JSON.stringify(trace.result.value)}</strong>
              {typeof trace.result.message === "string" && (
                <p>{trace.result.message}</p>
              )}
              <svg viewBox="0 0 94 78" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <path
                    key={i}
                    transform={`translate(${i * 6} ${i * 3})`}
                    d="M1 78C13 42 45 67 51 35S70 4 95 3"
                  />
                ))}
              </svg>
            </div>
            <div className="rb-section rb-check-title">
              <h3>{t("Execution steps")}</h3>
              <span>
                {checks.filter((s) => s.isPassed).length} / {checks.length}
              </span>
            </div>
            {checks.map((s) => (
              <button
                type="button"
                key={s.path}
                className={`rb-inspect${s.isPassed ? "" : " rejected"}`}
                onClick={() => inspect(s.path)}
                title={s.path}
              >
                {s.isPassed ? <Check /> : <X />}
                <span>{fieldKey(s.field ?? s.path)}</span>
                <ArrowUpRight />
              </button>
            ))}
          </>
        ) : validationError ? (
          <p className="rb-muted">{validationError}</p>
        ) : (
          <button
            type="button"
            className="rb-await"
            disabled={pending}
            onClick={onRun}
          >
            <Play />
            {t(pending ? "Running…" : "Run test to see the result")}
          </button>
        )}
      </div>
    </aside>
  );
}
