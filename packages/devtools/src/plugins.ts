import type { ComponentType } from "react";
import type { Snapshot, Run, Recorder, Policy } from "./runtime";
export interface ViewProps {
  state: Snapshot;
  policy?: Policy;
  run?: Run;
  recorder: Recorder;
  open: (name: string) => void;
  notify: (message: string) => void;
}
export type Slot =
  | "widget"
  | "toolbar"
  | "inspector"
  | "visualization"
  | "settings"
  | "contextMenu";
export interface Command {
  title: string;
  execute: (props: ViewProps) => void | Promise<void>;
}
export interface DevtoolsPlugin {
  id: string;
  setup: (ctx: {
    recorder: Recorder;
    tabs: {
      register: (tab: {
        title: string;
        component: ComponentType<ViewProps>;
      }) => void;
      open: (title: string) => void;
    };
    commands: { register: (cmd: Command) => void };
    add: (slot: Slot, component: ComponentType<ViewProps>) => void;
    notify: (message: string) => void;
    onRun: (fn: (run: Run) => void) => void;
  }) => void | (() => void);
}
export const defineDevtoolsPlugin = (plugin: DevtoolsPlugin) => plugin;
export function extensions(recorder: Recorder, plugins: DevtoolsPlugin[]) {
  const views = new Map<string, ComponentType<ViewProps>>();
  const slots = new Map<Slot, ComponentType<ViewProps>[]>();
  const commands: Command[] = [];
  const listeners = new Set<
    (action: "open" | "notify", value: string) => void
  >();
  const stops: (() => void)[] = [];
  const notify = (message: string) =>
    listeners.forEach((f) => f("notify", message));
  const open = (title: string) => listeners.forEach((f) => f("open", title));
  const ids = new Set<string>();
  const destroy = () => {
    listeners.clear();
    for (const stop of stops.reverse())
      try {
        stop();
      } catch {
        continue;
      }
  };
  try {
    for (const plugin of plugins) {
      if (!plugin.id || ids.has(plugin.id))
        throw new Error("Duplicate or empty DevTools plugin id");
      ids.add(plugin.id);
      const stop = plugin.setup({
        recorder,
        notify,
        tabs: {
          open,
          register: ({ title, component }) => {
            if (views.has(title)) throw new Error(`Duplicate tab ${title}`);
            views.set(title, component);
          },
        },
        commands: { register: (c) => commands.push(c) },
        add: (name, component) =>
          slots.set(name, [...(slots.get(name) ?? []), component]),
        onRun(fn) {
          let last = recorder.getSnapshot().runs.at(-1)?.key;
          stops.push(
            recorder.subscribe(() => {
              const { runs } = recorder.getSnapshot();
              if (last === runs.at(-1)?.key) return;
              let start = runs.length;
              while (start > 0 && runs[start - 1].key !== last) start--;
              last = runs.at(-1)?.key;
              for (const run of runs.slice(start))
                try {
                  fn(run);
                } catch {
                  notify(`${plugin.id} failed to process a run`);
                }
            }),
          );
        },
      });
      if (stop) stops.push(stop);
    }
  } catch (e) {
    destroy();
    throw e;
  }
  return { views, slots, commands, notify, open, listeners, destroy };
}
export type Extensions = ReturnType<typeof extensions>;
export function alerts(options: {
  slowMs?: number;
  changed?: boolean;
  errors?: boolean;
  ids?: string[];
}): DevtoolsPlugin {
  return defineDevtoolsPlugin({
    id: "usex.alerts",
    setup({ onRun, notify }) {
      const last = new Map<string, boolean>();
      onRun((r) => {
        if (options.ids && !options.ids.includes(r.id)) return;
        const id = JSON.stringify([r.environment, r.id]);
        const before = last.get(id);
        if (!r.error) last.set(id, r.trace.result.isPassed);
        if (last.size > 1000) last.delete(last.keys().next().value!);
        if (options.errors && r.error) notify(`${r.name} · ${r.error}`);
        else if (
          !r.error &&
          options.changed &&
          before !== undefined &&
          before !== r.trace.result.isPassed
        )
          notify(`${r.name} · decision changed`);
        else if (options.slowMs !== undefined && r.duration >= options.slowMs)
          notify(`${r.name} · ${r.duration.toFixed(2)} ms`);
      });
    },
  });
}
