# @usex/rule-engine-devtools

A React inspector for Rule Engine. Compare executions, follow individual checks and debug a fresh input without leaving the same workspace.

## Preview

From the repository root, install the locked dependencies and build the workspace once.

```sh
bun install --frozen-lockfile
bun run build
cd packages/devtools
bun run dev
```

Open the URL Vite prints (normally http://localhost:5182). Change the cart amount, destination or membership to run three real checkout policies. Open the floating dock with Alt R or load `/?panel` to start expanded. The original standalone inspector is at `/?view=inspector` and uses synthetic durations for its 32 sample traces.

## Quick start

```ts
if (import.meta.env.DEV) {
  const { createDevtools } = await import("@usex/rule-engine-devtools/mount");
  const tools = createDevtools({ panel: { rememberLayout: true } });
  import.meta.hot?.dispose(tools.destroy);
}
```

Install before evaluating rules. Keep a single copy of `@usex/rule-engine` in the client. The dock observes evaluations automatically. Optional registration supplies friendly names, categories and stable IDs.

## Embed

Import both stylesheets once, in this order. The component uses the host font stack with an Inter fallback when available. The demo supplies Inter locally.

```tsx
import "@usex/rule-engine-visualizer/styles";
import "@usex/rule-engine-devtools/styles";
import {
  RuleDevtools,
  type RuleDevtoolsProps,
} from "@usex/rule-engine-devtools";

export function PolicyConsole(props: RuleDevtoolsProps) {
  return <RuleDevtools {...props} title="Order routing" defaultTheme="light" />;
}
```

| Prop           | Meaning                                                        |
| -------------- | -------------------------------------------------------------- |
| `rule`         | RuleType for the revision being inspected                      |
| `input`        | Current criteria for a new live debugging session              |
| `traces`       | Readonly ExecutionTrace array, oldest first, for this revision |
| `title`        | Optional name in the header                                    |
| `defaultTheme` | Initial light or dark palette, defaults to light               |

Supply immutable inputs and append traces via a new bounded array. A trace number denotes its position within the supplied history. Selecting the newest trace follows incoming traces. Earlier selections remain pinned while their objects are present. Reset history and use a new React key when switching policy revisions.

## Read the workspace

- **Overview** reports all executions, pass rate, mean duration and the fraction of rule conditions and constraints visited at least once. The charts sample recent durations. Filtering the history leaves those totals unchanged.
- **History** lists the newest runs first. Filter by outcome, then select a trace. On smaller screens the history scrolls horizontally.
- **Timeline** selects the slowest check on a passing run or the first rejected check on a failed run. A rejected check inside an OR may still lead to a passing decision. Solid bars show individual checks. Striped bars show enclosing groups. The horizontal position is reconstructed from evaluation order and durations. Nested time is counted once. The estimate excludes work outside recorded steps.
- **Replay** uses stored steps only. Play, pause, step forward or backward, scrub the slider or cycle between 1×, 2× and 0.5×. Timing is illustrative. Playback never invokes the policy.
- **Inspector** shows the selected step, the engine explanation and decision, or the complete rule. Copy the displayed JSON using the clipboard button in a secure context. Actual and expected values appear only when recorded. Use `await engine.trace(rule, input, { includeValues: true })` with trusted data. The current input is never substituted for historical values.
- **Graph** switches between timing for the selected run, aggregate statistics and outcome coverage. Select a visited node to inspect its step. With no history, the underlying rule graph is still available.
- **Live debugger** evaluates the current input only after Start. Supply comma-separated breakpoint paths such as `$.conditions.and[2]`. Use Back, Next, Continue and Stop. Closing the dialog ends that debugging session. This does not undo external effects already started or append to your application's trace history.
- **Display** toggles the palette and expanded view. Escape dismisses the active dialog or exits expanded view. Layout adapts to the containing panel width.

Keep the inspector on trusted development screens. Captured values, messages, rule literals and clipboard content can contain private data. Use a sanitized revision and traces before sharing a screen or recording a demonstration.

## Verify

```sh
bun run test:types
bun run test:unit
bun run lint
bun run build
bun run build:demo
bun run preview:demo
```

The library build writes JavaScript, declarations and styles to dist. The standalone preview builds to dist-demo and is excluded from the package.

### Keyboard selection

Use Tab to reach the selected view and the arrow keys to switch between Timeline and Graph. The separate graph mode group controls Timing, Statistics and Coverage. The history filter keeps its native select behavior and uses an animated picker on supporting browsers. The operating system's reduced motion preference disables movement in these controls.

## Automatic discovery

Call `const recorder = createRecorder()` once before the first application evaluation, then subscribe with `recorder.subscribe(() => render(recorder.getSnapshot()))`. Call the returned unsubscribe function and `recorder.destroy()` at teardown. Use `recorder.register(rule, {id: "checkout", name: "Checkout", group: "Store"})` for named, unexecuted rules. Reusing the same registered object preserves its ID across revisions. Unnamed rules group by content fingerprint. Use one shared copy of core. Cache hits have no fictional steps. Each batch row carries the total call duration and a batch index.

Inputs and returned values are off by default. Rule definitions still contain literals. Configure `privacy.redact` with sensitive field names or dot paths. Use synthetic data when enabling `recording.captureInputs`, `recording.captureOutputs` or `discovery.captureSource`. Bound history with `recording.maxExecutions` and sample with `recording.sampleRate` (0–1). Pause drops in-flight records. Clear removes runs. Run `bun run test:unit test/runtime.test.ts` after rebuilding core.

## Floating dock

Import `createDevtools` from `@usex/rule-engine-devtools/mount` and call it in the client entry guarded by your development flag. Recording starts synchronously, the isolated Shadow DOM UI loads asynchronously. Await `tools.ready` if necessary. Call `tools.destroy()` during HMR disposal. Remounting on a target replaces its previous dock. Use `panel.mode: "headless"` for no DOM, or import `RuleDevtools` from the `/react` entry and render it once with stable config. The original named export from the root still accepts manual trace props.

Drag the dock to move it. Press Alt R to open or close, Escape to close, and drag the top grip or use Up and Down on it to adjust the height. Run `bun run test:unit test/dock.test.tsx` to check mounting and cleanup.

### Layout and preferences

```ts
const config = defineDevtoolsConfig({
  appearance: {
    theme: "auto",
    animations: true,
    density: "compact",
    glass: true,
  },
  dock: { position: "bottom-center", offset: 16, showActivity: true },
  panel: { mode: "overlay", height: "45vh", rememberLayout: true },
  shortcuts: { toggle: "Alt+R", pause: "Alt+P", search: "Mod+K" },
  tabs: { settings: true, timeline: true },
});
```

Choose floating or overlay for the bottom sheet, push for body padding, sidebar, fullscreen, standalone, embedded with a target, popup on launcher click or headless. Popup blockers fall back to the panel. Settings optionally saves height, position, density, theme, pinned and favorite IDs and motion in local storage. Theme options include midnight, obsidian, graphite, aurora, glass, light, daylight, dark, auto and custom with appearance.tokens. Override translated navigation labels in locale.messages and direction in locale.dir. The system reduced-motion preference always wins.

### Rule explorer

Search names, group, ID or revision, star frequent policies and pin important ones. Click a policy to follow its current revision. Inspect the ordered checks, errors, explanation, sanitized data flow, JSON and TypeScript. With captureSource enabled you can supply `openEditor(source)` to map a trusted local frame to your editor. Error details show the last active comparison and operand types without logging exception messages. Test with `bun run test:unit test/runtime.test.ts`.

### Live monitoring

Overview counts individual outcomes, measures call duration once per batch and charts the last 64 runs. The timeline aligns start times and spans, including concurrent calls. Zoom, scroll or filter by status and slow threshold. Only nearby rows are mounted. Pause before selecting a specific run in a high-volume stream. Timings depend on the browser clock. Configure `performance.slowThreshold` in milliseconds (default 10).

### Debugger

Select a run in Timeline, open Debugger, then use step buttons, scrub or play at 0.5× through 4×. Set a breakpoint at the selected step and cycle through always, match or fail. Breakpoints pause replay only. Visualizer shows skipped and pending nodes separately and jumps to an executed node on click. The debugger follows new runs until you select a historical row. A new execution resets replay.

### Profiler

Performance reports nearest-rank P50/P95/P99, cache hits, ordered flame spans, aggregate provider, mutation, policy and leaf operator wall times. Group durations already include child work. Categories overlap and should never be summed. The regression label flags a last call above the slow threshold and over 1.5× its previous nonzero cost. Treat it as a lead to investigate.

### Playground

Select a run, then open Playground. The editable JSON starts with the resolved input if available. Run sandbox validates the draft and traces it with a fresh Evaluator. It skips application providers and mutations. Use trusted rules only. This is draft isolation, not a security sandbox for arbitrary code. Redacted or missing values must be supplied manually. Open in Builder loads a separate canvas and undo stack. Apply to draft only updates the JSON. Reset from selection discards local changes. Expand any recent run to compare its environment, rule, input, decisions, output and timing with the baseline.

### Insights

Coverage uses completed retained traces for the selected ID and revision. Bar length indicates visits, while color distinguishes unseen, single-outcome and both-outcome paths. Field dependencies include references to other fields. Duplicate revisions, conflicts, unused rules and repeated masked inputs are review hints. Numeric and boolean samples are hypothetical. Copy Vitest or Jest regression tests from a captured input and restore masked values and any required providers before running them. Generated assertions check the decision even when output recording is off.

### Sessions

Filter the current buffer by rule, execution key or environment. Star rows to export a subset, or export the whole filter. The list shows the latest 200 matches. Import appends version 1 JSON with fresh keys, validates the complete recording, strips source paths and applies local capture limits and masks. Resume recording before import. Compare runs in Playground. The `/session` entry exposes `exportSession(runs)`, `readSession(text)` and `importSession(recorder, text)`. A validation failure with no executed steps can carry its invalid definition for diagnosis. Successful rows must have valid rules. Only import trusted development recordings, at most 8 MiB and 50,000 rows. Exported JSON can contain business logic, literal values and captured data.

### Commands, alerts and extensions

Use Ctrl/⌘ K (override `shortcuts.search`) to find commands, tabs and rules. Arrow keys move the highlight, Enter selects and Escape dismisses. Set `alerts: { slowMs: 20, errors: true, changed: true, ids: ["shipping"] }` to watch selected IDs. Omit ids to watch all. Decisions are compared per environment and rule.

```tsx
const audit = defineDevtoolsPlugin({
  id: "audit",
  setup(ctx) {
    ctx.tabs.register({
      title: "Audit",
      component: ({ state }) => <p>{state.runs.length} events</p>,
    });
    ctx.commands.register({
      title: "Show audit",
      execute: () => ctx.tabs.open("Audit"),
    });
    ctx.add("widget", ({ policy }) => <strong>{policy?.name}</strong>);
    ctx.onRun((run) => {
      if (run.error) ctx.notify(run.name + " failed");
    });
    return () => {
      /* release any resources owned by the plugin */
    };
  },
});
const tools = createDevtools({ plugins: [audit] });
```

Register synchronously with a unique id and tab title. Slots are widget, toolbar, inspector, visualization, settings and contextMenu (Rule actions). Components and commands receive the current snapshot, optional policy and run, recorder, open and notify. Automatic subscriptions end on destroy. Use only trusted plugins because they run in your application.

### Framework installation

For Vite, add `ruleDevtools({ rules: ["/src/rules/**/*.json"] })` from `@usex/rule-engine-devtools/vite` to plugins. This runs only during serve, deduplicates core, loads the optional default export of a root `rule-engine.config.ts` in the browser, registers matching default-exported rules by filename and disposes on HMR. Use root-relative globs, and set configFile to a different project-relative filename or false. Config is client code. Never put secrets in it.

For manual mounts guard the import with the framework's development flag so production bundlers can drop it. Pick one integration.

| Client                   | Development setup                                                                |
| ------------------------ | -------------------------------------------------------------------------------- |
| React or Next App Router | Render RuleDevtools from `/react` in a client component.                         |
| Vue 3.5+                 | `app.use(vueDevtools(config))`                                                   |
| Nuxt client plugin       | `export default defineNuxtPlugin(nuxtDevtools(config))`                          |
| SvelteKit                | `<div use:svelteDevtools={config}></div>`                                        |
| Angular                  | Call `angularDevtools(inject(DestroyRef), config)()` in the root component.      |
| Browser                  | `const dispose = installDevtools(config)` and call dispose when leaving the app. |

All helpers except the React component and Vite plugin are from `@usex/rule-engine-devtools/adapters`. They skip server rendering. Framework adapters use the same React-based dock, so install its React peers even for other host frameworks.

### Devframe and Vite DevTools

Install the optional peers `devframe` and `@vitejs/devtools-kit` alongside your Vite DevTools host. Add `ruleFrame()` from `@usex/rule-engine-devtools/frame` to Vite plugins in place of ruleDevtools. It pairs a headless client with the official Devframe adapter and mounts a self-contained inspector. A Devframe hub can also mount the default export of `/devframe`. Build the package first to produce the bundled relative-path SPA in dist/frame-ui. Different-origin or offline windows can use Sessions to import files manually.

The live bridge uses a same-origin BroadcastChannel, replaying up to 100 recent rows on connection. Enable it only on a trusted isolated development origin. Other pages on that origin can read published masked recordings. The normal floating dock does not publish to this channel. For a dedicated worker use `publishRuns(recorder, port1)` and `receiveRuns(tools, port2, onError)` from `/bridge` with a transferred MessageChannel. Start both ports, call both returned cleanup functions and close the ports on disposal. Connect publishers to consumers in one direction.

### Local backend traces

Instantiate `createDevtoolsServer({ origin: "http://localhost:3000", token })` from `/server` once in a development process. Supply a random session token (24+ URL-safe characters), bind to loopback and expose only a dedicated GET route. Call destroy on shutdown. No cross-origin access is enabled.

- Express or Node can mount `server.middleware` at a dedicated route.
- Hono can use `app.get("/__rules", server.hono)`.
- Bun can route the exact URL path to `server.fetch(request)`. Next route handlers can export `const GET = server.GET` using the Node runtime.
- Nest can import `RuleDevtoolsModule.register(options)` and inject `RULE_DEVTOOLS` for the same middleware. Module destruction clears the recorder.

In the browser add `remoteDevtools({ url: "/__rules", token: () => sessionToken })` from `/remote` to plugins. Obtain the ephemeral token locally, never in the published bundle or URL. The client polls same-origin loopback with a cursor every second (interval in ms, minimum 250), retries on disconnect, stops on disposal and skips paused recording. A new server instance resets the cursor. Each response contains up to 200 rows within the session size limit. Avoid private workloads and shared servers. All consumers of a token can inspect retained process-wide rule definitions.

### Inspect page elements

Register a stable ID such as `tools.register(rule, { id: "shipping" })` and use `<button {...bindRule("shipping")}>` in JSX or `data-rule-id="shipping"` in HTML. Choose Inspect element in the dock, hover to preview the latest decision, then click to open Rules without activating the host button. Escape cancels. Unmarked elements keep their normal behavior. Only explicitly marked elements are inspected.

### Optional assistant

Install `@usex/rule-engine-ai` on your server. Import `createAssistant` from `@usex/rule-engine-devtools/ai` there and call `const ask = createAssistant(model, "English")` with an AI SDK LanguageModel. Expose ask through your own authenticated, rate-limited endpoint. Validate the request and restrict allowed rules on your server. Configure the browser with `assistant: request => myClient.ask(request)` to show the Assistant tab. No request runs until you click an action. Explain, Suggest tests, Simplify and Find conflicts send the masked rule. Ask includes a question. Raw executions are excluded. Review provider permissions and rule literals before sending. Results are inert text, never applied or executed.

### Identity and retention

Automatic IDs use the sanitized rule content. Masked-only changes can share a revision. Register stable IDs before the first evaluation to associate revisions. Compiled and incremental evaluators clone their rules, so a snapshot inherits metadata only when one registration has that revision. Replacing a registration is safe across hot reloads. History is capped at 1,000 runs by default (maximum 50,000). The policy catalog retains at most the greater of 100 or the configured history limit. A failed batch lists attempted rows and retains the original batch size.

Use **Step through** in Playground for a fresh interactive evaluation. Next check advances one step, Continue finishes the traversal and Stop cancels before later checks. Leaving the view also releases a paused evaluator. This never pauses application requests. Use Debugger for recorded inputs whose providers are unavailable.

## Verification checklist

From the repository root run `bun run build`, `bun run test:types` and `bun run test:unit`. From packages/devtools run `bun run lint`, `bun run build:demo` and `bun run preview:demo`. Use a development browser with the local preview.

1. With the default $128 domestic member order, check for a $108.80 total, free delivery and three recorded executions. Switch to International. Delivery becomes $12, protection is included and the total becomes $120.80.
2. Open the dock, choose Inspect element and click Shipping. Inspect the fallback and expand the comparison. Change destination and confirm the next trace.
3. In Debugger choose a step, toggle a breakpoint and start playback from an earlier step. Switch to Visualizer. The selected path should change with the slider.
4. Open Playground using the command palette. Edit the input and step through the evaluation. Verify the live checkout stays unchanged and the sandbox creates no live rows. Open Builder and apply a draft.
5. Bookmark an execution in Sessions, export it and reimport it. Confirm a fresh key, then compare the two runs in Playground.
6. In a separate Vite client add only the Vite plugin. Test an unregistered rule and a matching JSON file. Confirm that the production build excludes the injected entry.

The recorder observes work in the current engine module instance. It cannot infer arbitrary UI bindings, recover historical calls made before installation, or reconstruct checks skipped by cache hits. Use explicit bindings for element selection and a bridge for separate processes. Recording adds timing and snapshot work. Reduce sampleRate or disable the recorder on high-volume paths. Pausing discards in-flight records and keeps the observer installed. Destroy removes the observer entirely.

## Reading the redesigned workspace

Overview plots up to 64 actual calls in recording order. Select a dot to inspect that execution. The ring summarizes the whole retained history, including fallbacks and errors. The adjacent latency and cache figures count each batch once. Rules shows the ordered decision path, while Debugger lets you jump to a numbered step. Timeline uses a waterfall, Performance uses separate percentile tiles, and Playground keeps the two JSON editors side by side when space allows. Insights, Sessions and Settings use coverage rows, selectable recordings and theme swatches. The views adapt to panel width and respect reduced motion.

See the [studio guide](./STUDIO.md) for tab tools, examples, limits and focused verification commands.

See [advanced tools](./ADVANCED.md) for cinema, experiments and integrations.
