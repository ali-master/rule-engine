# @usex/rule-engine-visualizer

A read-only React Flow explorer for Rule Engine JSON. Follow nested AND, OR and
NONE groups, inspect original values, and follow explicit TRUE/FALSE decisions.
The default decision view shows first-match route selection and each group's Boolean
paths. The separate **JSON structure** view shows ownership. Supply a core trace to highlight actual decisions. Neither view runs operators.

## Use

```tsx
import { RuleVisualizer } from "@usex/rule-engine-visualizer";
import "@usex/rule-engine-visualizer/styles";
import type { RuleType } from "@usex/rule-engine";

export function RuleMap({ rule }: { rule: RuleType }) {
  return <RuleVisualizer rule={rule} title="Eligibility policy" theme="dark" />;
}
```

Requires React and React DOM 19.3+. Install this package and its peer dependencies
in the consuming application. The stylesheet includes React Flow's base styles;
custom styles are scoped to `.rv-shell`.

## Explore

- Decision flow starts with the ordered routes: TRUE returns the matched condition's
  evaluated result; FALSE tries the next route. Only exhausting all routes reaches fallback.
- Open a decision to inspect its group. AND continues on TRUE and rejects on FALSE;
  OR continues on FALSE and accepts on TRUE; NONE continues on FALSE and rejects on TRUE.
  Breadcrumbs return to the containing decision. Empty AND/NONE are TRUE; empty OR is FALSE.
- TRUE links are solid green; FALSE links are dashed terracotta. Hover a connection
  to animate its direction. Reduced motion disables particles. These are possible
  outcomes, not evidence that an input passed or that an operator executed.
- Configured result payloads are labeled as configuration. The engine computes the
  actual returned value; the diagram does not simulate value propagation or messages.
- Search by field, operator or JSON path; selecting a result expands and focuses it.
- Select nodes (mouse or keyboard) to inspect the complete JSON definition.
- Switch horizontal/vertical layouts. In JSON structure, collapse individual branches
  or expand all; vertical mode uses an indented, depth-first outline.
  Scroll to read, pinch or use the controls to zoom, and use **Read from start**
  to return from the full-policy overview. **Fit view** shows the entire graph.
- Subtle SVG particles follow connector paths while preserving AND/OR/NONE line
  styles. Motion is decorative, not execution status, and respects reduced motion.
- Pan, zoom, fit the graph, or navigate with the interactive minimap.
- Read direct constraints as typed field cards inside AND/OR/NONE frames. Labeled arrows connect nested groups and results.
- Toggle light/dark mode (light by default). Open the inspector from the toolbar or by selecting a node; it stacks below the canvas on small screens.

`RuleVisualizer` accepts `rule`, `title`, initial `theme`, `className`, `style`, and
`onNodeSelect(path, value)` and `initialCollapsedPaths`. The latter sets collapsed
JSON paths on mount in the JSON structure view. Its default height is 740px;
override using `style`.
Treat rule props as immutable. No rule values are edited and no telemetry is sent.

`createRuleGraph(unknown)` validates the structural input and returns typed nodes
and edges. `layoutRuleGraph(graph, collapsedIds?, "LR" | "TB")` returns a new layout.
Both utilities are independent of React rendering. Paths are stable node IDs.
The layout embeds direct constraints using React Flow parent IDs and relative positions.
Single-key condition wrappers are folded into their logical group in the canvas;
the original graph, search results and inspector retain their complete source data.
Wrappers with extra metadata or multiple logical keys remain visible.
Empty groups and condition arrays are preserved. Unknown extra properties remain
available in the source inspector. A condition with multiple logical keys displays
each key separately in JSON structure. Decision flow rejects multiple logical keys,
empty top-level condition arrays and ambiguous predicate/group mixtures rather than
drawing a misleading Boolean decision. Operator names and values still require the
engine's own validation when evaluating.

## Limits

Accepts JSON-serializable data; cycles and malformed groups produce an inline error.
At most 5,000 generated nodes are accepted; excess input is rejected rather than
silently truncated. Extremely large values and graphs still use main-thread memory;
open individual groups or split policies for practical navigation. The default RuleVisualizer is read-only. WhatIf evaluates input and FlowEditor provides editing separately. Boolean paths
do not promise the engine's precise operator invocation/short-circuit order.

## Development

From the repository root:

```sh
bun install --frozen-lockfile
bun run --filter @usex/rule-engine-visualizer dev
bun run --filter @usex/rule-engine-visualizer build
bun run --filter @usex/rule-engine-visualizer test:unit
bun run --filter @usex/rule-engine-visualizer test:package
bun run --filter @usex/rule-engine-visualizer build:demo
```

The playground runs on port 5174 and defaults to a commerce order policy with
11 ordered business routes, 349 constraints, 138 logical groups and 124 unique
fields (638 source nodes). Its overview starts with the top-level business decisions
and their TRUE/FALSE outcomes; open a group, search, or select an isolated route.
The full JSON remains editable in the input panel.

The policy is in `src/examples/commerce-policy.json`; a complete synthetic order
is in `src/examples/commerce-order.json`. The routes cover invalid input, confirmed
fraud, payment recovery, manual review, inventory holds, B2B, customs, VIP delivery,
marketplace splitting, subscription renewal and domestic shipping. Conditions run
in order: the first match wins; the fallback holds capture and routes to triage.
Thresholds are illustrative business assumptions, not a production-approved policy.
Nested fields use `$.` JSONPath; monetary comparisons use a consistent order currency.
Each route and the fallback are exercised against the actual engine in the tests.

Library builds export ESM, declarations and `dist/style.css`.
Demo builds go to `dist-demo`. Root release scripts publish core, builder, then
visualizer, with an independent `rule-engine-visualizer@` tag prefix.

## Phase 2 — Live execution

Create the trace outside render and pass a fresh result when the input changes.

```tsx
const trace = await RuleEngine.getInstance().trace(rule, input);
const view = <RuleVisualizer rule={rule} trace={trace} />;
```

Import RuleEngine from @usex/rule-engine. Pair the trace with the same rule revision. Discard outdated responses when input changes rapidly. Omit trace to restore the static view. The decision footer shows the evaluated result. Open groups to see Passed, Failed and Skipped checks. Thick links follow the decisive Boolean path. Additional checks executed by the engine still display their own status. Select a leaf for timing and optional resolved values. Only enable includeValues for trusted viewers. The JSON structure tab remains static.

Run `bun run test:unit tests/decision-graph.test.ts` in this package after building core.

## Phase 6 — What-if simulation

```tsx
import { WhatIf } from "@usex/rule-engine-visualizer";

<WhatIf rule={rule} initialInput={{ total: 99 }} />;
```

Supply a stable rule and JSON-compatible starting object. The editable input is local. Reset restores the supplied object. After 200 ms without edits, the component runs the configured singleton engine, displays the result and overlays the decision path. Pending or invalid inputs show the static graph. Only the current response can update the view. In-flight operators are not cancelled, so use side-effect-free rules. No input is stored by this component. Remount to start a new draft. Run `bun run test:unit tests/what-if.test.ts` in this package.

The library leaves @usex/rule-engine external so the host and WhatIf share the same configured engine and operator registry.

## Phase 15 — Visual flow editor

```tsx
import { FlowEditor } from "@usex/rule-engine-visualizer";
<FlowEditor rule={rule} onChange={setRule} />;
```

Start with a valid JSON policy. Select a check to edit its JSON, replace the node or move a list item earlier or later. To append, choose Edit routes or select a group array in JSON structure. Replace the text with one child object and click Append JSON as child. Remove deletes one selected list element. Cancel leaves the policy alone. Changes reset the graph view. Removing a check or reordering routes can change outcomes. Retest before saving.

The controlled editor emits a new validated rule. It has no persistence. Use `editNode(rule, "$.conditions.and[0]", "replace", comparison)` for the same operation outside React. Valid actions are replace, append, remove, earlier and later. Invalid paths or structures throw. Use the read-only RuleVisualizer for viewing only. Run `bun run test:unit tests/editor.test.ts`.

## Phase 17A — Step debugger

Render `<RuleDebugger rule={rule} input={input} />` with a stable JSON snapshot. Start runs one input. Each completed check, group and fallback pauses execution. Next advances, Back inspects history without undoing effects, Continue skips remaining pauses and Stop requests cancellation at the next step. In-flight external work cannot be undone. Unmounting releases a paused run. Output is visible to the viewer. Use uninterrupted traces for timing measurements. The pause, resume and rejection tests are in core/test/trace.spec.ts.

## Phase 17B — Breakpoints

In RuleDebugger enter comma-separated step paths such as `$.conditions.and[1], $.default` before Start. Continue runs until the next listed step completes. Next always pauses. A skipped branch cannot trigger a breakpoint. Use exact paths from the current revision. Run `bun run test:unit tests/reports.test.ts` for the debugging and report helpers.

## Phase 17C — Trace replay

Render `<TraceReplay trace={saved} />` with a trusted saved execution trace. Play advances once per second, Pause freezes playback and the slider seeks to a completed step. The final frame includes the result. Playback uses no engine or network and ignores original elapsed time. Remount to reset playback. Only store traces permitted by your data policy.

## Phase 17D — Timing heatmap

Pass `highlights={heatmap(trace)}` to RuleVisualizer. Open groups in decision view to see leaf timings. Orange marks at least 75% of the maximum leaf duration, amber at least 35%, teal the rest. No mark means no recorded cost. Labels show milliseconds. Compare uninterrupted executions of the same revision. Relative colors do not indicate absolute latency thresholds.

## Phase 17E — Coverage map

Pass `highlights={coverageMap(rule, traces)}` to RuleVisualizer for a single rule revision. Each decision and leaf is marked Unvisited, True only, False only or Both outcomes. This measures observations, not the feasibility of a missing branch. Empty traces mark every check unvisited.

## Phase 17F — Compare revisions

Render `<VisualDiff before={original} after={edited} />` to navigate both revisions independently. Open groups to see added, removed and changed checks. The change list includes defaults and result payloads. compareGraphs compares serialized JSON by position, including object key order. Moving a row may change several paths. A changed parent includes child edits. This view does not prove a change of decision.

## Phase 17G — Graph export

Use `exportSvg(rule)` for a standalone SVG string of the full structural tree, independent of viewport and collapsed state. Each label is a compact preview of up to 100 characters. Keep the JSON policy as the source of truth. Exported labels may contain sensitive policy values.

In a browser use `const blob = await exportPng(rule)` for a PNG of the same tree. The longest side is capped at 8192 pixels. Create a temporary object URL for downloading and revoke it afterward. Large trees may be easier to read as SVG.

For a browser PDF use `await exportPdf(rule)`. It returns PDF bytes as Uint8Array. The PNG is scaled to A4 width and tiled vertically over multiple pages. Page breaks can cross a node. Use SVG for selectable text.

Use `exportMermaid(rule)` to return a Mermaid flowchart string. Place it in a mermaid code block. Arrows represent structural ownership, not evaluated decisions. Render only with a trusted Mermaid configuration.

## Phase 17H — Field dependency graph

Render `<DependencyGraph rules={{ shipping, discount }} />` for a directed adjacency list from each field or dynamic fact to all policies consuming it. The dependencies helper returns a Map of names to sets. Literal comparison references beginning with $. are included. Expand local references first. The graph cannot infer hidden reads inside user callbacks or relationships between differently spelled paths.

## Phase 17I — Execution statistics

Pass `highlights={executionStats(traces)}` to RuleVisualizer for pass counts, failure counts and mean milliseconds per visited check. Each completed visit contributes once. Unvisited nodes and fallback markers do not contribute. Compare traces of the same revision and exclude debugger waits. Group timing includes children.
