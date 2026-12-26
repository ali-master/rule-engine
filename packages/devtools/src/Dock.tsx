import { useLayout, Settings, matchesKey } from "./settings";
import { useSyncExternalStore, useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import type { PointerEvent, CSSProperties } from "react";
import {
  X,
  Workflow,
  Trash2,
  Settings2,
  Search,
  Play,
  Pause,
  PanelBottomOpen,
  Minimize2,
  Maximize2,
  Layers,
  GripVertical,
  ExternalLink,
  Clock3,
  Activity,
} from "lucide-react";
import type { DockProps, DevtoolsConfig } from "./mount";
import type { Run, Recorder } from "./runtime";
import { milliseconds } from "./model";
import sheet from "./dock.css?inline";
const pages = ["Overview", "Rules", "Timeline", "Settings"];
function Outcome({ run }: { run: Run }) {
  return (
    <span
      className={run.error ? "bad" : run.trace.result.isPassed ? "ok" : "warn"}
    >
      {run.error ? "Error" : run.trace.result.isPassed ? "Matched" : "Fallback"}
    </span>
  );
}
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
function Dock({ recorder, options }: DockProps) {
  const { dock = {}, panel = {} } = options;
  const preferences = useLayout(options);
  const { layout, change } = preferences;
  const { height, theme } = layout;
  const tabs = pages.filter(
    (page) => options.tabs?.[page.toLowerCase()] !== false,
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

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const selectedRun = runs.find((r) => r.key === selected) ?? latest;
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
    const remove = mount(win.document.body, recorder, {
      ...options,
      panel: { ...panel, mode: "standalone", open: true },
    });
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
  }, [open, options, recorder]);
  const live = paused ? "Paused" : active ? `${active} running` : "Live";
  const base = {
    bottom: dock.offset ?? 16,
    translate: `${offset.x}px ${offset.y}px`,
  } as CSSProperties;
  return (
    <div
      className="tool"
      data-theme={theme}
      data-motion={layout.motion}
      data-density={layout.compact ? "compact" : "comfortable"}
      data-radius={options.appearance?.radius}
      data-glass={options.appearance?.glass}
      dir={options.locale?.dir ?? "ltr"}
      style={
        {
          "--accent": options.appearance?.accentColor,
          ...Object.fromEntries(
            Object.entries(options.appearance?.tokens ?? {}).map(([key, v]) => [
              `--${key}`,
              v,
            ]),
          ),
        } as CSSProperties
      }
    >
      {!open ? (
        <button
          aria-label="Open Rule DevTools"
          title="Open Rule DevTools"
          className={`launch ${layout.position} ${dock.autoHide ? "hide" : ""}`}
          style={base}
          onPointerDown={(e) => {
            if (dock.draggable !== false) drag(e);
          }}
          onClick={(e) => {
            if (!movedRef.current || !e.detail) {
              if (panel.mode === "popup") detach();
              else setOpen(true);
            }
            movedRef.current = false;
          }}
        >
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
                  [Activity, Workflow, Clock3, Settings2][
                    pages.indexOf(name)
                  ] ?? Activity;
                return (
                  <button
                    key={name}
                    aria-pressed={tab === name}
                    onClick={() => setTab(name)}
                  >
                    <Icon />
                    {t(name)}
                  </button>
                );
              })}
            </nav>
            <div className="actions">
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
            <aside>
              <label className="search">
                <Search />
                <input
                  placeholder="Find a rule…"
                  aria-label="Find a rule"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <h4>Detected rules · {policies.length}</h4>
              {policies
                .filter((p) =>
                  p.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((p) => (
                  <button
                    className="policy"
                    key={p.id}
                    aria-pressed={selectedRun?.id === p.id}
                    onClick={() => {
                      setSelected(
                        [...runs].reverse().find((r) => r.id === p.id)?.key ??
                          "",
                      );
                      setTab("Rules");
                    }}
                  >
                    <Workflow />
                    {p.name}
                    <b>{runs.filter((r) => r.id === p.id).length}</b>
                  </button>
                ))}
            </aside>
            <article>
              {tab === "Settings" ? (
                <Settings {...preferences} />
              ) : !runs.length ? (
                <div className="empty">
                  <Activity />
                  <h2>Listening for rules</h2>Run a rule in your app to inspect
                  it here.
                </div>
              ) : tab === "Rules" && selectedRun ? (
                <>
                  <h2>{selectedRun.name}</h2>
                  <pre>{JSON.stringify(selectedRun.trace, null, 2)}</pre>
                </>
              ) : (
                <>
                  <h2>
                    {tab} <small>{runs.length} executions</small>
                  </h2>
                  {[...runs].reverse().map((run) => (
                    <button
                      key={run.key}
                      className="row"
                      onClick={() => {
                        setSelected(run.key);
                        setTab("Rules");
                      }}
                    >
                      <span>{run.name}</span>
                      <Outcome run={run} />
                      <code>{milliseconds(run.duration)} ms</code>
                    </button>
                  ))}
                </>
              )}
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
) {
  const host = target.ownerDocument.createElement("div");
  host.dataset.ruleDevtools = "";
  target.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const root = createRoot(shadow);
  root.render(
    <>
      <style>{sheet}</style>
      <Dock recorder={recorder} options={options} />
    </>,
  );
  return () => {
    root.unmount();
    host.remove();
  };
}
