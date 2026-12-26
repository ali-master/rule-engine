import { useState, useRef, useMemo, useEffect } from "react";
import type { CSSProperties } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import {
  X,
  Workflow,
  Undo2,
  Sun,
  Redo2,
  Plus,
  Play,
  PanelLeft,
  Moon,
  Minus,
  Minimize2,
  Maximize2,
  Layers,
  FlaskConical,
  Download,
  ChevronRight,
  CheckCircle2,
  Braces,
  AlertCircle,
} from "lucide-react";
import { useUnifiedRuleStore } from "../stores/unified-rule-store";
import { sampleEcommerceData, ecommerceFields } from "../data/sample-data";
import { operatorConfigs } from "../utils/operators";
import { ruleTemplate } from "../utils/authoring";
import type { RuleBuilderProps, FieldConfig } from "../types";
import { HistoryViewer } from "./history-viewer";
import { useLabels } from "./BuilderLocale";
import { withRoutes, routes, Flow, append } from "./studio/Flow";
import { Library, createCheck } from "./studio/fields";
import { Source, problem, pretty, Bench } from "./studio/Bench";
import type { Run } from "./studio/Bench";
import "../styles/studio.css";

const defaults = ecommerceFields.map((f) => ({
  ...f,
  name:
    f.name.includes(".") && !f.name.startsWith("$.") ? `$.${f.name}` : f.name,
}));
const examples = [{ name: "Sample order", input: sampleEcommerceData }];
function download(rule: RuleType) {
  const url = URL.createObjectURL(
    new Blob([pretty(rule)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "rule.json";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function RuleBuilder({
  store: useStore = useUnifiedRuleStore,
  className = "",
  title,
  showViewer = true,
  showImportExport = true,
  viewerPosition = "right",
  fields = defaults,
  operators = operatorConfigs,
  customValueInputs,
  onRuleChange,
  theme,
  defaultTheme = "light",
  testCases = examples,
  initialTrace,
  readOnly = false,
}: RuleBuilderProps) {
  const t = useLabels();
  const { rule, setRule, undo, redo, history, historyIndex } = useStore();
  const [dark, setDark] = useState(defaultTheme === "dark");
  const [json, setJson] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [expanded, setExpanded] = useState(false);
  const [panel, setPanel] = useState("");
  const [focus, setFocus] = useState<string>();
  const [input, setInput] = useState(() => pretty(testCases[0]?.input ?? {}));
  const [last, setLast] = useState<Run | undefined>(() =>
    initialTrace ? { rule, input, trace: initialTrace } : undefined,
  );
  const [pending, setPending] = useState(false);
  const templatesRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const validation = useMemo(() => RuleEngine.validate(rule), [rule]);
  const current =
    last?.rule === rule && last.input === input ? last : undefined;
  const matched = current?.trace?.steps.find(
    (s) =>
      s.kind === "group" &&
      s.isPassed &&
      /^\$\.conditions(\[\d+\])?$/.test(s.path),
  );
  const match = current?.trace
    ? matched
      ? Number(matched.path.match(/\d+/)?.[0] ?? 0)
      : -1
    : undefined;
  useEffect(() => {
    onRuleChange?.(rule);
  }, [onRuleChange, rule]);
  function commit(next: RuleType, action: string) {
    if (readOnly) return;
    setRule(next, action, action);
    setFocus(undefined);
  }
  function addField(field: FieldConfig) {
    const [first, ...rest] = routes(rule);
    commit(
      withRoutes(rule, [
        append(first ?? {}, createCheck(field, operators)),
        ...rest,
      ]),
      `Add ${field.label ?? field.name}`,
    );
    setPanel("");
    setJson(false);
  }
  async function run() {
    if (pending || !validation.isValid) return;
    setPending(true);
    setLast(undefined);
    setFocus(undefined);
    setPanel("bench");
    try {
      const data = JSON.parse(input);
      if (!data || typeof data !== "object" || Array.isArray(data))
        throw new Error(t("Expected a single JSON object"));
      const trace = await RuleEngine.getInstance().trace(rule, data);
      setLast({ rule, input, trace });
    } catch (err) {
      setLast({ rule, input, error: problem(err) });
    } finally {
      setPending(false);
    }
  }
  function inspect(path: string) {
    setFocus(path);
    setPanel("");
    setJson(false);
    requestAnimationFrame(() =>
      canvasRef.current
        ?.querySelector(`[data-path="${path}"]`)
        ?.scrollIntoView({ block: "nearest", inline: "nearest" }),
    );
  }
  const colors = theme?.colors;
  const styles = {
    fontFamily: theme?.fontFamily,
    "--rb-accent": colors?.primary,
    "--rb-paper": colors?.card ?? colors?.background,
    "--rb-canvas": colors?.background,
    "--rb-ink": colors?.foreground,
    "--rb-soft": colors?.muted,
    "--rb-edge": colors?.border,
    "--rb-line": colors?.border,
    "--rb-red": colors?.destructive,
    "--rb-wash": colors?.accent,
  } as CSSProperties;
  return (
    <section
      className={[
        "rb-studio",
        dark ? "rb-night" : "",
        expanded ? "rb-expanded" : "",
        viewerPosition === "bottom" ? "rb-bottom" : "",
        !showViewer ? "rb-no-bench" : "",
        className,
      ].join(" ")}
      style={styles}
      aria-label={t("Rule Builder")}
      data-panel={panel}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !templatesRef.current?.open) {
          if (panel) setPanel("");
          else setExpanded(false);
        }
      }}
    >
      <header className="rb-header">
        <div className="rb-brand">
          <span>
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m3 9 11-6 11 6-11 6z" fill="#ffffff38" />
              <path d="m3 14 11 6 11-6M3 19l11 6 11-6" />
            </svg>
          </span>
          {t("Rule Builder")}
        </div>
        {title && (
          <div className="rb-title">
            <ChevronRight />
            <strong>{title}</strong>
          </div>
        )}
        <span
          className={`rb-valid${validation.isValid ? "" : " draft"}`}
          title={validation.error?.message}
        >
          {validation.isValid ? <CheckCircle2 /> : <AlertCircle />}
          {t(validation.isValid ? "Valid" : "Draft")}
        </span>
        <div className="rb-actions">
          {!readOnly && (
            <>
              <button
                type="button"
                className="rb-tool"
                aria-label={t("Undo")}
                title={t("Undo")}
                onClick={undo}
                disabled={!historyIndex}
              >
                <Undo2 />
              </button>
              <button
                type="button"
                className="rb-tool"
                aria-label={t("Redo")}
                title={t("Redo")}
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
              >
                <Redo2 />
              </button>
              <HistoryViewer store={useStore} className="rb-history rb-tool" />
            </>
          )}
          <button
            type="button"
            className="rb-tool"
            aria-label={t(dark ? "Light mode" : "Dark mode")}
            title={t(dark ? "Light mode" : "Dark mode")}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {showImportExport && (
            <button
              type="button"
              className="rb-outline rb-export"
              aria-label={t("Export")}
              onClick={() => download(rule)}
            >
              <Download />
              <span>{t("Export")}</span>
            </button>
          )}
          {showViewer && (
            <button
              type="button"
              className="rb-primary"
              disabled={pending || !validation.isValid}
              onClick={run}
            >
              <Play />
              {t(pending ? "Running…" : "Run test")}
            </button>
          )}
        </div>
      </header>
      <div className="rb-layout">
        <Library
          onClose={() => setPanel("")}
          fields={fields}
          readOnly={readOnly}
          onAdd={addField}
          templates={() => templatesRef.current?.showModal()}
        />
        <div className="rb-editor">
          <div className="rb-toolbar">
            <button
              type="button"
              aria-label={t("Toggle fields")}
              className="rb-tool rb-fields-toggle"
              aria-pressed={panel === "fields"}
              onClick={() => setPanel(panel === "fields" ? "" : "fields")}
            >
              <PanelLeft />
            </button>
            <div className="rb-tabs">
              <button
                type="button"
                aria-pressed={!json}
                onClick={() => {
                  setJson(false);
                  setPanel("");
                }}
              >
                <Workflow />
                {t("Builder")}
              </button>
              <button
                type="button"
                aria-pressed={json}
                onClick={() => {
                  setJson(true);
                  setPanel("");
                }}
              >
                <Braces />
                JSON
              </button>
            </div>
            <div className="rb-actions">
              {!json && (
                <div className="rb-zoom">
                  <button
                    type="button"
                    className="rb-tool"
                    aria-label={t("Zoom out")}
                    disabled={zoom <= 70}
                    onClick={() => setZoom(zoom - 10)}
                  >
                    <Minus />
                  </button>
                  <button
                    type="button"
                    aria-label={t("Reset zoom")}
                    onClick={() => setZoom(100)}
                  >
                    {zoom}%
                  </button>
                  <button
                    type="button"
                    className="rb-tool"
                    aria-label={t("Zoom in")}
                    disabled={zoom >= 150}
                    onClick={() => setZoom(zoom + 10)}
                  >
                    <Plus />
                  </button>
                </div>
              )}
              <button
                type="button"
                className="rb-tool rb-expand"
                aria-label={t(expanded ? "Exit expanded view" : "Expand view")}
                title={t(expanded ? "Exit expanded view" : "Expand view")}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? <Minimize2 /> : <Maximize2 />}
              </button>
              {showViewer && (
                <button
                  type="button"
                  className="rb-tool rb-test-toggle"
                  aria-pressed={panel === "bench"}
                  aria-label={t("Toggle test bench")}
                  onClick={() => setPanel(panel === "bench" ? "" : "bench")}
                >
                  <FlaskConical />
                </button>
              )}
            </div>
          </div>
          <div className="rb-canvas" hidden={json} ref={canvasRef}>
            <div className="rb-zoomed" style={{ zoom: zoom / 100 }}>
              <Flow
                rule={rule}
                commit={commit}
                match={match}
                config={{
                  readOnly,
                  dark,
                  fields,
                  operators,
                  custom: customValueInputs,
                  focus,
                  clearFocus: () => setFocus(undefined),
                }}
              />
            </div>
          </div>
          <Source
            visible={json}
            rule={rule}
            readOnly={readOnly}
            importable={showImportExport}
            commit={commit}
          />
        </div>
        {panel && (
          <button
            type="button"
            className="rb-dismiss"
            aria-label={t("Close panel")}
            onClick={() => setPanel("")}
          />
        )}
        {showViewer && (
          <Bench
            onClose={() => setPanel("")}
            cases={testCases}
            run={current}
            input={input}
            setInput={setInput}
            pending={pending}
            validationError={
              validation.isValid
                ? undefined
                : validation.error?.message ||
                  t("Complete the rule before testing.")
            }
            onRun={run}
            inspect={inspect}
          />
        )}
      </div>
      <dialog
        className="rb-dialog"
        ref={templatesRef}
        aria-label={t("Rule templates")}
      >
        <div className="rb-section">
          <Layers />
          <h2>{t("Rule templates")}</h2>
          <button
            type="button"
            className="rb-tool"
            aria-label={t("Close")}
            onClick={() => templatesRef.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          {t(
            "Replace this draft with a template. Undo restores your previous rule.",
          )}
        </p>
        {(["discount", "pricing", "access", "validation"] as const).map(
          (name) => (
            <button
              type="button"
              key={name}
              onClick={() => {
                commit(ruleTemplate(name), `Use ${name} template`);
                setJson(false);
                setPanel("");
                templatesRef.current?.close();
              }}
            >
              <Workflow />
              {t(name)}
              <ChevronRight />
            </button>
          ),
        )}
      </dialog>
    </section>
  );
}
