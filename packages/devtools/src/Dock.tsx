import { Cursors } from "./Cursors";
import { nav } from "./studio/Shortcuts";
import { Widgets } from "./Widgets";
import { Island } from "./Island";
import { xray } from "./xray";
import { catalog } from "./studio/catalog";
import { Assistant } from "./Assistant";
import { pickRule } from "./picker";
import {
  X,
  Workflow,
  Trash2,
  Sparkles,
  Settings2,
  Scan,
  Play,
  Pause,
  PanelTop,
  PanelBottomOpen,
  Minimize2,
  Maximize2,
  Lightbulb,
  LayoutGrid,
  Layers,
  GripVertical,
  Gauge,
  FlaskConical,
  ExternalLink,
  Command as CommandIcon,
  Clock3,
  ChevronRight,
  Bug,
  Archive,
  Activity,
} from "lucide-react";
import {
  useSyncExternalStore,
  useState,
  useRef,
  useMemo,
  useEffect,
  useCallback,
  createElement,
} from "react";
import { Palette, Boundary } from "./Palette";
import type { Slot, Command } from "./plugins";
import { Sessions } from "./Sessions";
import { Insights } from "./Insights";
import { Profiler } from "./Profiler";
import { Playground } from "./Playground";
import { Replay } from "./Replay";
import { Monitor } from "./Monitor";
import { Explorer, Details } from "./Explorer";
import { useLayout, Settings, matchesKey } from "./settings";
import { createRoot } from "react-dom/client";
import type { PointerEvent, CSSProperties } from "react";
import type { DockProps, DevtoolsConfig } from "./mount";
import type { Run, Recorder } from "./runtime";
import { milliseconds } from "./model";
import sheet from "./dock.css?inline";
const pages = [
  "Overview",
  "Rules",
  "Timeline",
  "Debugger",
  "Performance",
  "Playground",
  "Insights",
  "Sessions",
  "Assistant",
  "Settings",
];
function Spark({ runs }: { runs: readonly Run[] }) {
  const data = runs.slice(-22);
  const max = Math.max(0.01, ...data.map((r) => r.duration));
  return (
    <svg className="spark" viewBox="0 0 64 24" aria-hidden="true">
      {data.map((r, i) => (
        <path
          key={r.key}
          stroke={
            r.error
              ? "#fa718c"
              : r.trace.result.isPassed
                ? "#58e1b5"
                : "#ab94ff"
          }
          strokeLinecap="round"
          strokeWidth="2"
          d={`M${2 + i * 2.85} 21v-${3 + (15 * r.duration) / max}`}
        />
      ))}
    </svg>
  );
}
function Dock({ recorder, options, sdk }: DockProps) {
  const { dock = {}, panel = {} } = options;
  const [style, setStyle] = useState<DevtoolsConfig["appearance"]>();
  const appearance = style ?? options.appearance;
  const preferences = useLayout(options);
  const { layout, change } = preferences;
  const previousLayoutRef = useRef(layout);
  useEffect(() => {
    if (previousLayoutRef.current !== layout) {
      previousLayoutRef.current = layout;
      recorder.audit("Preferences");
    }
  }, [layout, recorder]);
  const { height, theme } = layout;
  const tabs = useMemo(
    () =>
      [...pages, ...sdk.views.keys()].filter(
        (page) =>
          (page !== "Assistant" || !!options.assistant) &&
          options.tabs?.[page.toLowerCase()] !== false,
      ),
    [sdk, options],
  );
  const t = (key: string) => options.locale?.messages?.[key] ?? key;
  const setHeight = (height: string) => change({ height });
  const popupRef = useRef<Window | null>(null);
  useEffect(
    () => () => {
      popupRef.current?.close();
    },
    [],
  );
  const state = useSyncExternalStore(recorder.subscribe, recorder.getSnapshot);
  const { runs, policies, active, paused } = state;
  const latest = runs.at(-1);
  const [open, setOpen] = useState(
    panel.open ??
      ["standalone", "embedded", "fullscreen"].includes(panel.mode ?? ""),
  );
  const [full, setFull] = useState(
    panel.mode === "fullscreen" || panel.mode === "standalone",
  );
  const [tab, setTab] = useState(
    tabs.find(
      (page) => page.toLowerCase() === panel.defaultTab?.toLowerCase(),
    ) ??
      tabs[0] ??
      "Overview",
  );

  const [marks, setMarks] = useState<string[]>([]);
  const [tool, setTool] = useState(
    options.workspace?.splitView ? "Split workspace" : "",
  );
  const tools = catalog.filter((t) => t.tab === tab);
  const [expandedTab, setExpandedTab] = useState("");
  const expanded = expandedTab === tab;
  const railRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = railRef.current;
    const current = rail?.querySelector<HTMLButtonElement>(
      "button[aria-pressed=true]",
    );
    if (rail && current && !expanded)
      rail.scrollLeft +=
        current.getBoundingClientRect().left -
        rail.getBoundingClientRect().left -
        16;
  }, [tab, tool, expanded]);
  const activeTool = tools.find((t) => t.title === tool);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [policyId, setPolicyId] = useState("");
  const [selected, setSelected] = useState("");
  const [picking, setPicking] = useState(false);
  useEffect(() => {
    if (!picking) return;
    return pickRule(
      options.target?.ownerDocument ?? document,
      recorder,
      (id) => {
        setPicking(false);
        setOpen(true);
        if (id && recorder.getSnapshot().policies.some((p) => p.id === id)) {
          setPolicyId(id);
          setSelected("");
          setTool("");
          setTab("Rules");
        } else if (id) sdk.notify(`Unknown rule · ${id}`);
      },
    );
  }, [picking, recorder, sdk, options]);
  const [palette, setPalette] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    const listener = (type: string, value: string) => {
      if (type === "notify") setToast(value);
      else {
        setOpen(true);
        setTool("");
        setTab(value);
      }
    };
    sdk.listeners.add(listener);
    return () => {
      sdk.listeners.delete(listener);
    };
  }, [sdk]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(setToast, 4500, "");
    return () => clearTimeout(timer);
  }, [toast]);
  const chosen = policies.find((p) => p.id === policyId);
  const selectedRun =
    runs.find((r) => r.key === selected) ??
    (chosen
      ? [...runs]
          .reverse()
          .find((r) => r.id === chosen.id && r.revision === chosen.revision)
      : latest);
  const policy = selectedRun ?? chosen ?? policies[0];
  const openTool = useCallback(
    (title: string) => {
      if (
        selectedRun &&
        [
          "Trace notes",
          "GitHub issue",
          "Record as test",
          "Fact mocking",
          "Reproduction playground",
          "Fix input",
          "Scenario branches",
          "Context chat",
          "Natural language drafts",
          "Share session",
          "Decision cinema",
          "Visual breakpoints",
          "Presentation mode",
          "Threaded comments",
          "Incident investigation",
          "AI fix preview",
          "Review workspace",
          "Timeline branching",
          "Chaos engineering",
          "Parallel universe",
        ].includes(title)
      )
        setSelected(selectedRun.key);
      setTool(title);
      setExpandedTab("");
    },
    [selectedRun],
  );
  function choose(id: string) {
    setSelected("");
    setPolicyId(id);
    setTool("");
    setTab("Rules");
  }
  useEffect(() => {
    if (options.inspector?.xray)
      xray.start(recorder, (id) => {
        setOpen(true);
        setSelected("");
        setPolicyId(id);
        setTool("");
        setTab("Rules");
      });
    return () => xray.get(recorder)?.stop();
  }, [recorder, options]);
  const View = sdk.views.get(tab);
  const context = {
    state,
    policy,
    run: selectedRun,
    recorder,
    notify: sdk.notify,
    open: sdk.open,
  };
  const slot = (name: Slot) =>
    sdk.slots.get(name)?.map((C, i) => (
      <Boundary key={name + i}>
        <C {...context} />
      </Boundary>
    ));
  const commands: Command[] = palette
    ? [
        ...sdk.commands,
        ...catalog
          .filter((t) => tabs.includes(t.tab))
          .map((t) => ({
            title: `${t.title} · ${t.tab}`,
            execute: () => {
              setOpen(true);
              setTab(t.tab);
              openTool(t.title);
            },
          })),
        {
          title: paused ? "Resume recording" : "Pause recording",
          execute: () => recorder.pause(!paused),
        },
        ...tabs.map((name) => ({
          title: `Open ${t(name)}`,
          execute: () => sdk.open(name),
        })),
        ...policies.map((p) => ({
          title: `${p.group} / ${p.name}`,
          execute: () => {
            setOpen(true);
            choose(p.id);
          },
        })),
      ]
    : [];
  const ref = useRef<HTMLDivElement>(null);
  const movedRef = useRef(false);
  function detach() {
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.focus();
      return;
    }
    const win = window.open("", "_blank", "popup,width=1100,height=700");
    if (!win) {
      setOpen(true);
      return;
    }
    popupRef.current = win;
    win.document.title = "Rule DevTools";
    const remove = mount(
      win.document.body,
      recorder,
      {
        ...options,
        panel: { ...panel, mode: "standalone", open: true },
      },
      sdk,
    );
    win.addEventListener("pagehide", remove, { once: true });
    setOpen(false);
  }
  function drag(e: PointerEvent<HTMLElement>, resize = false) {
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    const startHeight = ref.current?.getBoundingClientRect().height ?? 0;
    const startX = e.clientX;
    const startY = e.clientY;
    movedRef.current = false;
    el.setPointerCapture(e.pointerId);
    el.onpointermove = (next) => {
      const dx = next.clientX - startX;
      const dy = next.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) < 4 && !movedRef.current) return;
      movedRef.current = true;
      if (resize)
        setHeight(
          `${Math.min(
            window.innerHeight - 8,
            Math.max(260, startHeight - dy),
          )}px`,
        );
      else
        setOffset({
          x:
            offset.x +
            Math.max(6 - box.left, Math.min(innerWidth - box.right - 6, dx)),
          y:
            offset.y +
            Math.max(6 - box.top, Math.min(innerHeight - box.bottom - 6, dy)),
        });
    };
    el.onlostpointercapture = () => {
      el.onpointermove = null;
    };
  }
  useEffect(() => {
    if (!open || panel.mode !== "push" || full) return;
    const body = document.body;
    const old = body.style.paddingBottom;
    body.style.paddingBottom = height;
    return () => {
      body.style.paddingBottom = old;
    };
  }, [height, open, full, panel.mode]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const action = open && !palette ? nav(e, options.shortcuts) : undefined;
      if (action) {
        if (action.tool) {
          const t = catalog.find(
            (t) => t.title === action.tool && tabs.includes(t.tab),
          );
          if (!t) return;
          setTab(t.tab);
          openTool(t.title);
        } else if (action.move) {
          if (action.tab && tabs.length) {
            setTab(
              tabs[
                (tabs.indexOf(tab) + action.move + tabs.length) % tabs.length
              ],
            );
            setTool("");
          } else if (runs.length)
            setSelected(
              runs[
                (runs.findIndex((r) => r.key === selectedRun?.key) +
                  action.move +
                  runs.length) %
                  runs.length
              ].key,
            );
        }
        e.preventDefault();
        return;
      }
      if (matchesKey(e, options.shortcuts?.search ?? "Mod+K")) {
        e.preventDefault();
        setPalette(true);
        return;
      }
      if (matchesKey(e, options.shortcuts?.pause ?? "Alt+P")) {
        e.preventDefault();
        recorder.pause(!recorder.getSnapshot().paused);
      }
      if (matchesKey(e, options.shortcuts?.toggle ?? "Alt+R")) {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape" && open) setOpen(false);
    };
    const win = ref.current?.ownerDocument.defaultView ?? window;
    win.addEventListener("keydown", key);
    return () => win.removeEventListener("keydown", key);
  }, [
    open,
    options,
    recorder,
    palette,
    tabs,
    tab,
    runs,
    selectedRun,
    openTool,
  ]);
  const live = paused ? "Paused" : active ? `${active} running` : "Live";
  const base = {
    bottom: dock.offset ?? 16,
    translate: `${offset.x}px ${offset.y}px`,
  } as CSSProperties;
  return (
    <div
      className="tool"
      data-theme={theme}
      data-motion={style?.animations ?? layout.motion}
      data-density={layout.compact ? "compact" : "comfortable"}
      data-radius={appearance?.radius}
      data-glass={appearance?.glass}
      dir={options.locale?.dir ?? "ltr"}
      style={
        {
          fontFamily: appearance?.font,
          "--accent": appearance?.accentColor,
          ...Object.fromEntries(
            Object.entries(appearance?.tokens ?? {}).map(([key, v]) => [
              `--${key}`,
              v,
            ]),
          ),
        } as CSSProperties
      }
    >
      {!open && !picking && !!dock.widgets?.length && (
        <Widgets
          widgets={dock.widgets}
          rows={runs}
          ids={dock.watchedIds ?? []}
        />
      )}
      {toast && (
        <button className="toast" role="status" onClick={() => setToast("")}>
          {toast} ×
        </button>
      )}
      {palette && (
        <Palette
          context={context}
          close={() => setPalette(false)}
          commands={commands}
        />
      )}
      {picking ? (
        <button className="toast" onClick={() => setPicking(false)}>
          Inspect a rule · Esc to cancel
        </button>
      ) : !open ? (
        <button
          data-variant={dock.variant}
          aria-label="Open Rule DevTools"
          title="Open Rule DevTools"
          className={`launch ${layout.position} ${dock.autoHide ? "hide" : ""}`}
          style={base}
          onPointerDown={(e) => {
            if (dock.draggable !== false) drag(e);
          }}
          onClick={(e) => {
            if (!movedRef.current || !e.detail) {
              if (
                dock.variant === "dynamic-island" &&
                latest &&
                dock.adaptive !== false &&
                (latest.error ||
                  latest.duration >= (options.performance?.slowThreshold ?? 10))
              ) {
                setSelected(latest.key);
                setTab("Rules");
                setTool("");
              }
              if (panel.mode === "popup") detach();
              else setOpen(true);
            }
            movedRef.current = false;
          }}
        >
          {dock.variant === "dynamic-island" ? (
            <Island
              latest={dock.adaptive === false ? undefined : latest}
              limit={options.performance?.slowThreshold ?? 10}
              live={live}
              count={dock.showBadge === false ? undefined : policies.length}
            />
          ) : (
            <>
              {" "}
              <span className="logo">
                <Layers />
              </span>
              <strong>Rule DevTools</strong>
              {dock.showBadge !== false && (
                <b className="count">{policies.length}</b>
              )}
              <i className={paused ? "off" : latest?.error ? "error" : ""} />
              {live}
              {dock.showActivity !== false && <Spark runs={runs} />}
              {dock.showMetrics !== false && latest && (
                <code>{milliseconds(latest.duration)} ms</code>
              )}
              <PanelBottomOpen />
            </>
          )}{" "}
        </button>
      ) : (
        <section
          ref={ref}
          aria-label="Rule DevTools"
          className={`panel ${full ? "full" : (panel.mode ?? "overlay")}`}
          style={{ height }}
        >
          {!full && panel.mode !== "sidebar" && panel.resizable !== false && (
            <button
              className="resize"
              aria-label="Resize panel"
              onPointerDown={(e) => drag(e, true)}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown")
                  setHeight(
                    `${Math.max(
                      260,
                      (ref.current?.clientHeight ?? 300) +
                        (e.key === "ArrowUp" ? 30 : -30),
                    )}px`,
                  );
              }}
            >
              <GripVertical />
            </button>
          )}
          <header>
            <span className="logo">
              <Layers />
            </span>
            <strong>Rule DevTools</strong>
            <span className="live">
              <i className={paused ? "off" : ""} />
              {live}
            </span>
            <nav>
              {tabs.map((name) => {
                const Icon =
                  [
                    Activity,
                    Workflow,
                    Clock3,
                    Bug,
                    Gauge,
                    FlaskConical,
                    Lightbulb,
                    Archive,
                    Sparkles,
                    Settings2,
                  ][pages.indexOf(name)] ?? Activity;
                return (
                  <button
                    key={name}
                    aria-pressed={tab === name}
                    onClick={() => {
                      if (policy && ["Playground", "Assistant"].includes(name))
                        setPolicyId(policy.id);
                      setTool("");
                      setTab(name);
                    }}
                  >
                    <Icon />
                    {t(name)}
                  </button>
                );
              })}
            </nav>
            <div className="actions">
              {slot("toolbar")}
              <button title="Inspect element" onClick={() => setPicking(true)}>
                <Scan />
              </button>
              <button title="Commands" onClick={() => setPalette(true)}>
                <CommandIcon />
              </button>
              <button
                title={paused ? "Resume" : "Pause"}
                onClick={() => recorder.pause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button title="Clear history" onClick={() => recorder.clear()}>
                <Trash2 />
              </button>
              {panel.mode !== "standalone" && (
                <button title="Open in new window" onClick={detach}>
                  <ExternalLink />
                </button>
              )}
              <button title="Toggle full screen" onClick={() => setFull(!full)}>
                {full ? <Minimize2 /> : <Maximize2 />}
              </button>
              <button title="Close" onClick={() => setOpen(false)}>
                <X />
              </button>
            </div>
          </header>
          <main>
            <Explorer
              pins={layout.pins}
              stars={layout.stars}
              setPins={(pins) => change({ pins })}
              setStars={(stars) => change({ stars })}
              state={state}
              current={policy}
              choose={choose}
            />
            <article key={tab} data-view={tab}>
              {options.collaboration?.cursors && (
                <Cursors
                  recorder={recorder}
                  config={options.collaboration}
                  view={JSON.stringify([tab, tool, policy?.id])}
                />
              )}
              {tools.length > 0 && (
                <div className="rail">
                  <div
                    className="subnav"
                    ref={railRef}
                    data-expanded={expanded}
                  >
                    <button
                      aria-pressed={!activeTool}
                      onClick={() => {
                        setTool("");
                        setExpandedTab("");
                      }}
                    >
                      <PanelTop />
                      {t(tab)}
                    </button>
                    {tools.map((entry, i) => (
                      <button
                        key={entry.title}
                        aria-pressed={entry === activeTool}
                        onClick={() => {
                          openTool(entry.title);
                        }}
                      >
                        <span aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {entry.title}
                      </button>
                    ))}
                  </div>
                  <button
                    className="rail-toggle"
                    aria-label="Show all tools"
                    aria-expanded={expanded}
                    title="Show all tools"
                    onClick={() => setExpandedTab(expanded ? "" : tab)}
                  >
                    <LayoutGrid />
                    {tools.length}
                  </button>
                </div>
              )}
              <Boundary
                key={
                  tab + tool + policy?.revision + (activeTool ? policy?.id : "")
                }
              >
                {tab === "Overview" && slot("widget")}
                {tab === "Settings" && slot("settings")}
                {tab === "Rules" && (
                  <>
                    {slot("inspector")}
                    {sdk.slots.has("contextMenu") && (
                      <details>
                        <summary>Rule actions</summary>
                        {slot("contextMenu")}
                      </details>
                    )}
                  </>
                )}
                {tab === "Debugger" && slot("visualization")}
                {activeTool ? (
                  <section className="studio">
                    <div className="crumb">
                      <Sparkles /> {t(tab)} <ChevronRight />{" "}
                      {String(tools.indexOf(activeTool) + 1).padStart(2, "0")}
                      {selectedRun && (
                        <span>
                          #{selectedRun.key} · {selectedRun.environment}
                        </span>
                      )}
                    </div>
                    <h2>
                      {activeTool.title} <small>{policy?.name}</small>
                    </h2>
                    {createElement(activeTool.component, {
                      ...context,
                      preview: setStyle,
                      options: { ...options, appearance },
                      inspect: (key: string) => {
                        setSelected(key);
                        setTab("Rules");
                        setTool("");
                      },
                      select: (id: string) => {
                        setOpen(true);
                        choose(id);
                      },
                    })}
                  </section>
                ) : View ? (
                  createElement(View, context)
                ) : tab === "Performance" && runs.length ? (
                  <Profiler
                    runs={runs}
                    run={selectedRun}
                    threshold={options.performance?.slowThreshold ?? 10}
                  />
                ) : tab === "Debugger" ? (
                  selectedRun ? (
                    <Replay
                      recorder={recorder}
                      run={selectedRun}
                      key={selectedRun.key}
                      threshold={options.performance?.slowThreshold ?? 10}
                    />
                  ) : (
                    <p>Select a recorded execution</p>
                  )
                ) : tab === "Playground" ? (
                  policy ? (
                    <Playground
                      onStart={() => recorder.audit("Simulation")}
                      key={policy.revision}
                      policy={policy}
                      run={selectedRun}
                      runs={runs}
                    />
                  ) : (
                    <p>Select a rule</p>
                  )
                ) : tab === "Insights" ? (
                  policy ? (
                    <Insights state={state} policy={policy} run={selectedRun} />
                  ) : (
                    <p>Select a rule</p>
                  )
                ) : tab === "Sessions" ? (
                  <Sessions
                    marks={marks}
                    setMarks={setMarks}
                    recorder={recorder}
                    runs={runs}
                    inspect={(key) => {
                      setSelected(key);
                      setTool("");
                      setTab("Rules");
                    }}
                  />
                ) : tab === "Assistant" ? (
                  policy && options.assistant ? (
                    <Assistant
                      key={policy.revision}
                      policy={policy}
                      ask={options.assistant}
                    />
                  ) : (
                    <p>Select a rule</p>
                  )
                ) : tab === "Settings" ? (
                  <Settings {...preferences} />
                ) : tab === "Rules" && policy ? (
                  <Details
                    policy={policy}
                    run={selectedRun}
                    openEditor={options.openEditor}
                  />
                ) : !runs.length ? (
                  <div className="empty">
                    <Activity />
                    <h2>Listening for rules</h2>Run a rule in your app to
                    inspect it here.
                  </div>
                ) : (
                  <Monitor
                    key={tab}
                    runs={runs}
                    timeline={tab === "Timeline"}
                    threshold={
                      options.performance?.highlightSlowRules === false
                        ? Infinity
                        : (options.performance?.slowThreshold ?? 10)
                    }
                    inspect={(key) => {
                      setSelected(key);
                      setTool("");
                      setTab("Rules");
                    }}
                  />
                )}
              </Boundary>
            </article>
          </main>
          <footer>
            <span>{policies.length} rules</span>
            <span>{runs.length} executions</span>
            <span>{runs.filter((r) => r.error).length} errors</span>
            <code>{options.shortcuts?.toggle ?? "Alt+R"}</code>
          </footer>
        </section>
      )}
    </div>
  );
}
export function mount(
  target: HTMLElement,
  recorder: Recorder,
  options: DevtoolsConfig,
  sdk: DockProps["sdk"],
) {
  const host = target.ownerDocument.createElement("div");
  host.dataset.ruleDevtools = "";
  target.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const root = createRoot(shadow);
  root.render(
    <>
      <style>{sheet}</style>
      <Dock sdk={sdk} recorder={recorder} options={options} />
    </>,
  );
  return () => {
    root.unmount();
    host.remove();
  };
}
