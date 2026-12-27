# Advanced Rule DevTools

Start in a development build. Open the dock with Alt+R and search by title with Mod+K. Use trusted definitions and synthetic inputs. Experiments run locally unless a transport or assistant is configured. A finite sample describes only tested cases. Run commands from packages/devtools.

## First investigation

1. Open the [demo](./README.md#preview) with `/?panel`. Change the checkout total, then select the shipping evaluation. In **Decision cinema**, advance one step at a time. Hover or focus a node in the lens to inspect its value. Group nodes represent the nearest recorded parent.
2. In **Visual breakpoints**, arm a condition and click **Start sandbox**. Compare the paused actual value with its expected threshold. Continue to the next armed step or stop. Capture inputs only for development data you are permitted to inspect.
3. In the experiment forms, edit the visible parameters or expand **Experiment settings · JSON** for arrays and nested values. Both editors share the same draft. **Reset** restores the starting parameters. Run again after editing to get a new result.
4. Open **Decision health center**. Adjust the latency budget and change a factor’s weight to zero to exclude it. A dash means no weighted measurement is available. Compare scores using the same sample and weights.

| Tools                                              | Sections |
| -------------------------------------------------- | -------- |
| Playback, debugging and diagnosis                  | 1–10     |
| Interactive visualizations and sandbox experiments | 11–20    |
| Session recording and UI correlation               | 21–30    |
| Performance and data controls                      | 31–40    |
| Assistant and team reviews                         | 41–50    |
| Extensions, automation and workspace controls      | 51–60    |
| Business metrics and operations                    | 61–70    |

## Development setup

Use the [mount instructions](./README.md#quick-start) for the standard dock. For the browser extension, opt in only on a trusted development page.

```ts
if (import.meta.env.DEV) {
  const { createDevtools } = await import("@usex/rule-engine-devtools/mount");
  const { exposePanel } = await import("@usex/rule-engine-devtools/browser");
  const tools = createDevtools({ recording: { captureInputs: true } });
  const stop = exposePanel(tools, window);
  import.meta.hot?.dispose(() => {
    stop();
    tools.destroy();
  });
}
```

For shared sessions, mount one handler per authorized team. The adapter below assumes the host supplies `verifyMembership` and `getShortLivedToken`. Never derive the member’s role from posted data.

```ts
// Server module, mounted at /debug/team for GET and POST
import { createRoom } from "@usex/rule-engine-devtools/room";
export const handle = createRoom(async (request) => {
  const member = await verifyMembership(request, "team");
  if (!member) return undefined;
  return { name: member.name, role: member.canEdit ? "editor" : "viewer" };
});
```

```ts
// Client module, with publishing disabled for viewers
const tools = createDevtools({
  collaboration: { endpoint: "/debug/team", token: getShortLivedToken },
});
```

Use a sanitized recording for local tools. Run each command separately after building the package. The second command waits for an MCP client on standard input.

```sh
node bin/cli.mjs monitor ./session.json --once
node bin/mcp.mjs ./session.json list inspect trace
```

## Feature reference

### 1. Decision cinema

Debugger → **Decision cinema**. Select a recorded run and press Play. Step back, jump to a node or choose a speed. The illuminated path follows recorded completion order, including group results. Playback is illustrative and does not repeat application calls. Empty traces have no frames.

Verify with `bun run test:unit test/next01.test.tsx`.

### 2. Execution waterfall

Performance → **Execution waterfall**. Select the frame and compare the latest 60 runs with same-page tracedFetch requests on a common time axis. Each bar starts at the observed time and shows inclusive elapsed milliseconds. Fact and mutation offsets require the updated core. A tilde marks older subevents with unknown offsets. Requests omit queries and bodies.

Verify with `bun run test:unit test/next02.test.tsx`.

### 3. Live decision stream

Timeline → **Live decision stream**. Newest decisions enter from above. Filter by rule, environment or outcome, hold a snapshot without pausing recording and open a retained row for details. The view renders at most 120 matches. An evicted item cannot be inspected.

Verify with `bun run test:unit test/next03.test.tsx`.

### 4. Visual breakpoints

Debugger → **Visual breakpoints**. Click nodes to arm them before starting the sandbox. Continue resumes until the next visited breakpoint. Stop or leave the view to cancel. Short-circuited checks are never reached. Requires recorded input and a self-contained rule.

Verify with `bun run test:unit test/next04.test.tsx`.

### 5. Debug lens

Debugger → **Debug lens**. Hover, focus or tap a node to magnify its values and elapsed time. The chain uses trace order, with unavailable operands left out. Move with Tab to inspect without a mouse.

Verify with `bun run test:unit test/next05.test.tsx`.

### 6. Automatic bug hunter

Insights → **Automatic bug hunter**. Choose a captured input and specify an optional invariant (always pass, always fail or repeatable only). Probe up to 128 single-field boundary values, nulls and type changes. Failures include the witness and error. Verify custom dependencies before interpreting a sandbox error as a defect.

Verify with `bun run test:unit test/next06.test.tsx`.

### 7. Minimal reproduction

Debugger → **Minimal reproduction**. Start with a captured case that reproduces a surprising outcome. The reducer removes input keys and nested condition array items while preserving validation and the baseline result or error message. It tries up to 256 deletions, reports the retained case and never edits the live rule. A local minimum may still be reducible by changing multiple fields.

Verify with `bun run test:unit test/next07.test.tsx`.

### 8. Decision inconsistencies

Insights → **Decision inconsistencies**. Compare repeated executions with identical rule, revision, environment, captured input, resolved input and observed fact operands. Overrides, masked inputs and missing fact values are excluded. Compare only what was recorded. Clock reads and hidden provider state can explain differences.

Verify with `bun run test:unit test/next08.test.tsx`.

### 9. Suspicious conditions

Insights → **Suspicious conditions**. Review repeated comparisons, inverted numeric bounds and strict equality comparisons with mismatched observed primitive types. Each warning includes the condition path. Matches in separate branches may be deliberate.

Verify with `bun run test:unit test/next09.test.tsx`.

### 10. Debug recommendations

Debugger → **Debug recommendations**. Get next steps ranked by failure, inconsistent outcomes, suspicious checks, missing input and unvisited paths for the selected revision. Each action opens a relevant dock tab and identifies the suggested tool. No requests are sent.

Verify with `bun run test:unit test/next10.test.tsx`.

### 11. Decision universe

Overview → **Decision universe**. Rotate the WebGL scene with the orbit slider. Group names define clusters, shared fields form links and point size reflects call count. Select a rule by its labelled legend. The graph displays the first 80 policies. The legend works without WebGL.

Verify with `bun run test:unit test/next11.test.tsx`.

### 12. Sankey decisions

Insights → **Sankey decisions**. Follow the selected rule from its entry through distinct visited paths to match, fallback or error. Ribbon thickness represents share of retained calls. Hover a ribbon or open the path legend for exact counts and step sequences.

Verify with `bun run test:unit test/next12.test.tsx`.

### 13. Decision sunburst

Insights → **Decision sunburst**. Each concentric ring follows the nested group and comparison paths in the selected definition. Sibling segments have equal angular spans. Click a segment or its label to drill into the subtree. Root restores the full graph.

Verify with `bun run test:unit test/next13.test.tsx`.

### 14. Execution calendar

Timeline → **Execution calendar**. The heat grid ends on the most recent recorded UTC day. Select calls, errors or outcome transitions for each rule. Click a day for exact counts and jump to a decision. Days outside the current recorder or imported session have no samples.

Verify with `bun run test:unit test/next14.test.tsx`.

### 15. Decision boundary map

Insights → **Decision boundary map**. Choose two distinct input paths and numeric endpoints. Sweep 21 values per axis over the captured input. Mint tiles match and amber tiles fall back. Hover or focus to inspect coordinates. Replace masked fields before interpreting the map. Only sampled grid points are evaluated.

Verify with `bun run test:unit test/next15.test.tsx`.

### 16. Chaos engineering

Playground → **Chaos engineering**. Set input, optional drop (top-level key), provider name without @fact:, response and fault. delay applies delayMs up to 2 seconds. timeout and disconnect inject local provider failures only when read. Missing providers remain unavailable. Application traffic is unaffected.

Verify with `bun run test:unit test/next16.test.tsx`.

### 17. Monte Carlo simulation

Playground → **Monte Carlo simulation**. Set 1–10,000 trials and numeric ranges per field. Each field takes [minimum, maximum] and uses independent uniform or triangular draws. Results show counts and empirical percentages per distinct outcome. No population guarantees. Simulations yield every 100 trials.

Verify with `bun run test:unit test/next17.test.tsx`.

### 18. Parallel universe

Playground → **Parallel universe**. Edit input and provide one to eight rule definitions in rules. The default duplicates the selected definition so you can edit a candidate. Calls start together and report outcomes or validation errors by slot without aborting sibling evaluations.

Verify with `bun run test:unit test/next18.test.tsx`.

### 19. Traffic simulator

Performance → **Traffic simulator**. Use an array of stages. Each stage schedules users simultaneous local evaluations for rounds iterations with a gap in ms. Increase users across stages to ramp up or create a burst. Results include throughput, error count and observed p95. This measures one browser event loop with no external requests.

Verify with `bun run test:unit test/next19.test.tsx`.

### 20. Sensitivity analysis

Insights → **Sensitivity analysis**. Provide a map of field paths to candidate arrays. Each comparison changes exactly one field on the same captured baseline. Rankings measure the fraction of alternatives that change the decision or output. They depend on your chosen alternatives.

Verify with `bun run test:unit test/next20.test.tsx`.

### 21. Session filmstrip

Timeline → **Session filmstrip**. Start capture on a secure origin, choose the development tab in the browser picker and trigger evaluations. The recorder samples the most recent available video frame on completion. Click a thumbnail to open its decision. Stop releases the stream. Leaving the view also discards up to 40 local thumbnails. Screens may contain sensitive text. Frames are never included in exports.

Verify with `bun run test:unit test/next21.test.tsx`.

### 22. Deterministic replay

Debugger → **Deterministic replay**. Rebuild from the captured timestamp, resolved input and recorded provider values. Expose host randomness as named facts so its recorded draws are reused. Replay freezes six built-in relative date comparisons. Review the reproduced result beside the original. Unknown providers, masked data and unmodified custom clocks cannot be reconstructed.

Verify with `bun run test:unit test/next22.test.tsx`.

### 23. Timeline branching

Timeline → **Timeline branching**. Set start to a retained run key and patch to top-level input replacements. Fork the next 100 calls into an isolated sequence, carrying the patch forward. Each step uses that event's own captured input and observed providers. Edit and repeat to explore a different future. Missing dependencies are reported per event.

Verify with `bun run test:unit test/next23.test.tsx`.

### 24. Cross-session comparison

Sessions → **Cross-session comparison**. Paste two exported version 1 recordings in the left and right editors. Alignment uses the correlation ID, rule ID and occurrence within the session. The first changed result, visited path, missing or extra call is reported. Timing noise is ignored. Use stable IDs across recordings.

Verify with `bun run test:unit test/next24.test.tsx`.

### 25. Bookmark collections

Sessions → **Bookmark collections**. Name a collection and choose Add decision. A run can appear once in each named collection. Click a saved entry to inspect or remove it individually. Collections stay local to the recorder across tab changes. Evicted runs appear disabled and are omitted from ordinary session exports.

Verify with `bun run test:unit test/next25.test.tsx`.

### 26. UI decision overlay

Rules → **UI decision overlay**. Use data-rule-id or bindRule on UI elements. Start labels to show actual DOM state and the latest matching decision with its first failed comparison. Hidden nodes appear in the panel because they have no visible anchor. Timing and association are evidence, not proof of cause. Stop or leave the view to remove labels.

Verify with `bun run test:unit test/next26.test.tsx`.

### 27. Render correlation

Performance → **Render correlation**. Import renderAdapter from the mount entry. Pass renderAdapter(tools, "ship") to React Profiler onRender or call the returned callback from a Vue update hook with ("Cart","update",elapsedMs). The latest preceding execution of that ID within 250 ms of the render window is linked. The in-memory activity buffer holds 250 events. Proximity does not establish causality.

Verify with `bun run test:unit test/next27.test.tsx`.

### 28. Interaction recorder

Timeline → **Interaction recorder**. Start recording and interact with the host document. Clicks, form changes, hash changes and history traversal use only event type and an optional data-rule-id. Input values, text, URL and keystrokes are excluded. The next 1,000 ms or next action bounds the possible decisions. Stop or leave the view to detach.

Verify with `bun run test:unit test/next28.test.tsx`.

### 29. State dependencies

Rules → **State dependencies**. Wrap an isolated update with await traceChange(tools, "cart.total", async () => update()). The activity records which new executions completed during that update and intersects their dependencies with the supplied path. Include asynchronous rendering in the callback. Concurrent updates can overlap. Values are never logged.

Verify with `bun run test:unit test/next29.test.tsx`.

### 30. Redundant evaluations

Performance → **Redundant evaluations**. Find repeated non-cached evaluations within 250 ms with identical resolved inputs, revision, environment and results. Calls with provider dependencies, redaction, failures and overrides are excluded. Compare adjacent state updates in State dependencies before removing a call.

Verify with `bun run test:unit test/next30.test.tsx`.

### 31. CPU sampling

Performance → **CPU sampling**. Paste a Chrome CPU profile (nodes, samples and timeDeltas). Enter the exact wrapper function name used exclusively for this rule. The table aggregates sampled leaf time under that frame by operator or function. Time deltas are converted from microseconds. Names lost to minification and overlapping samples limit attribution.

Verify with `bun run test:unit test/next31.test.tsx`.

### 32. Memory leak investigation

Performance → **Memory leak investigation**. Take a baseline, repeat an interaction and sample after clearing or evicting old runs. Weak references track up to 500 original run objects without retaining them. Live objects outside the recorder and positive heap growth are leads only. Garbage collection timing and page-wide memory vary.

Verify with `bun run test:unit test/next32.test.tsx`.

### 33. Cache intelligence

Performance → **Cache intelligence**. Move the capacity slider to simulate LRU eviction across the buffer. Compare observed hit and miss counts with estimated cold and capacity misses. The model keys on environment, ID, revision and input, skipping absent or masked inputs. It does not infer actual cache internals or provider freshness.

Verify with `bun run test:unit test/next33.test.tsx`.

### 34. Operator costs

Performance → **Operator costs**. Sort observed comparisons by total elapsed time, average time or call count. The bars scale to the largest value. Group timers and reused comparisons are excluded to avoid counting nested time twice.

Verify with `bun run test:unit test/next34.test.tsx`.

### 35. Optimization preview

Performance → **Optimization preview**. Select a flat AND or OR of literal built-in comparisons. The candidate puts frequently decisive checks first. Run the sandbox on up to 100 captured cases, five passes each. Only candidates matching every observed result are exposed for manual review. Results include parsing overhead and cannot establish general equivalence.

Verify with `bun run test:unit test/next35.test.tsx`.

### 36. Sensitive data flow

Sessions → **Sensitive data flow**. Enter a dot-separated input path to trace identical primitive values or redaction markers through resolved data, recorded fact operands and output. The view prints paths only. Matching values do not prove provenance. Redacted values cannot be linked across stages.

Verify with `bun run test:unit test/next36.test.tsx`.

### 37. Permission matrix

Insights → **Permission matrix**. Define a list of role, resource, action and expected allow flags. Each row becomes a sandbox input. A match means allow. Compare expected versus actual before applying any policy. Errors never count as a denial or successful comparison.

Verify with `bun run test:unit test/next37.test.tsx`.

### 38. Failure behavior

Insights → **Failure behavior**. Set the input field to omit and a provider to interrupt. Compare the sandbox decision with normal, missing-field, provider-error and timeout scenarios. A match is interpreted as allow. Exceptions are reported as unresolved. A provider that is not read is explicitly marked. No application fallback is assumed.

Verify with `bun run test:unit test/next38.test.tsx`.

### 39. Decision integrity

Insights → **Decision integrity**. Capture a baseline and keep the panel open to monitor added, removed and modified definitions, revisions, environment and recording settings. Only differing IDs are shown. This local comparison is not an authenticity certificate.

Verify with `bun run test:unit test/next39.test.tsx`.

### 40. Data retention

Settings → **Data retention**. Set recording.maxAgeMs and recording.maxExecutions in the recorder config. Apply a lifetime in minutes and a count limit from this panel to prune immediately and continue automatic cleanup. Zero minutes disables expiry. Purge clears captured runs including notes. Expired data cannot be restored. Local history, exported files and other applications have independent storage.

Verify with `bun run test:unit test/next40.test.tsx`.

### 41. AI debugging agent

Assistant → **AI debugging agent**. Requires assistant. Review the selected definition and step outcomes. Start launches two requests, one for at most 12 structured cases and one for diagnosis from the local comparison verdicts. Generated inputs are interpreted only as JSON. No shell, source code, live providers or edits are available to the model.

Verify with `bun run test:unit test/next41.test.tsx`.

### 42. Natural language analytics

Assistant → **Natural language analytics**. Ask in Persian or English, for example «کدام Ruleها در ۵۰۰ اجرای اخیر بیشتر از ۱۰ میلی‌ثانیه زمان برده‌اند؟» (Which rules exceeded 10 ms in the last 500 calls?). Numeric window and minimum latency filters run locally. The assistant receives the question, selected rule and aggregate table for interpretation. Raw inputs stay local.

Verify with `bun run test:unit test/next42.test.tsx`.

### 43. AI test gaps

Assistant → **AI test gaps**. Save fixtures using Record as test. This view runs those inputs for the selected revision, identifies untested outcomes and requests business scenarios for missing paths. Inspect the outgoing prompt first. The provider receives the rule, uncovered paths and optional business goal, without fixture values.

Verify with `bun run test:unit test/next43.test.tsx`.

### 44. Decision documentation

Assistant → **Decision documentation**. Choose Engineering, QA or Product. Preview the rule and up to five recent path summaries, request a Markdown explanation and review before exporting. Examples contain decision flags, not captured inputs. Provider output stays plain text.

Verify with `bun run test:unit test/next44.test.tsx`.

### 45. AI fix preview

Assistant → **AI fix preview**. Describe a correction, review the rule and request a draft. The assistant must return a validated draft. Compare structural changes and up to 50 captured examples. Request suggested tests separately. Reject clears the draft. Accept downloads a JSON copy for review and leaves the application unchanged.

Verify with `bun run test:unit test/next45.test.tsx`.

### 46. Live collaboration

Sessions → **Live collaboration**. Create one server handler per room with createRoom from @usex/rule-engine-devtools/room. Pass a host authorization callback that verifies the bearer token and room membership, returning { name, role: "editor" } or { name, role: "viewer" } or undefined. Mount the returned Web Request handler behind HTTPS with request body limits. Configure collaboration: { endpoint: "/debug/team", token: getShortLivedToken, publish: true } in the host. Viewers omit publish. Each client polls every 750 ms. Editors can stream rule IDs, timing and up to 200 comparison flags including imported runs. Keep IDs non-sensitive. The in-memory server keeps 500 events until restart. No credentials are persisted.

Verify with `bun run test:unit test/next46.test.tsx`.

### 47. Multiplayer cursors

Enable collaboration.cursors on each participant and set publish for editors. Pointer positions, tab, tool and selected rule ID are shared inside the dock only. Visible peers are restricted to the same tab, tool and rule and expire after five seconds. Use distinct display names. Cursor writes are throttled to two per second.

Verify with `bun run test:unit test/next47.test.tsx`.

### 48. Threaded comments

Sessions → **Threaded comments**. Join a collaboration room. Choose a rule revision and optionally a condition path, then post a comment. Use @name to mention a teammate in the thread. Reply, resolve and reopen are editor operations. Mentions are visible in the room only. Do not include personal data. Messages expire with the shared event buffer.

Verify with `bun run test:unit test/next48.test.tsx`.

### 49. Presentation mode

Debugger → **Presentation mode**. Choose a recorded trace and start presentation. The modal isolates one check at a time with enlarged labels and a progress strip. Move with arrow keys or the on-screen controls. Escape or Close returns to the dock. Only path flags and timing appear.

Verify with `bun run test:unit test/next49.test.tsx`.

### 50. Review workspace

Sessions → **Review workspace**. Edit a candidate or select a local version. Inspect the diff and run saved tests from the current revision. Connected editors can publish the status and test counts for that exact candidate. Approval requires passing local tests. The room rejects approvals with missing or failing counts, and rejects passed counts above the total. Counts are reported by the editor and are not independently verified by the room. The latest status is advisory and does not deploy changes or replace server-side approvals.

Verify with `bun run test:unit test/next50.test.tsx`.

### 51. Browser extension

Load extensions/browser as an unpacked Chrome extension or select its manifest as a temporary Firefox add-on. In a trusted development page import exposePanel from @usex/rule-engine-devtools/browser and call const stop = exposePanel(tools, window). Open the browser developer tools and select Rule Engine. The extension polls the fixed opt-in bridge for 100 recent summaries, without host permissions or captured operands. Call stop() on teardown. Page scripts can read the exposed summaries.

Verify with `bun run test:unit test/next51.test.tsx`.

### 52. VS Code extension

Build with bun run build:editor. Start VS Code with --extensionDevelopmentPath=/absolute/path/to/packages/devtools/dist/vscode. Place a comment containing @rule ship on a source line. Run Rule Engine: Load recording and choose a trusted session JSON file. The editor displays the most recent revision's status, latency, failures and visited leaf coverage. Reload after exporting a new session. No file is changed and no network request is made.

Verify with `bun run test:unit test/next52.test.tsx`.

### 53. MCP server

Point a local stdio client at node bin/mcp.mjs /path/session.json list inspect trace. Optional tool suffixes are explain, simulate, benchmark, generateTests and compareSessions. The latter takes a second recording as JSON text in the other argument. No filesystem tool is exposed. With no suffixes only rules.list is registered. Use trusted recordings and approve each additional capability explicitly. Inspection and fixtures can expose captured data. For embedded transports use createRuleServer(rows, allowed) from the mcp entry.

Verify with `bun run test:unit test/next53.test.tsx`.

### 54. CLI live monitor

After building, run node bin/cli.mjs monitor session.json or use the installed rule-devtools monitor session.json command. Re-export the same recording to refresh every second. For the existing local server use monitor http://127.0.0.1:PORT/path with USEX_RULE_TOKEN set in the environment. Type a substring to filter, :all to reset or :q to stop. Use --once in CI. The loopback monitor requests the newest 200 executions (`tail=1`) on each poll. File monitoring searches the whole recording. Both print up to 24 matching summaries.

Verify with `bun run test:unit test/next54.test.tsx`.

### 55. Plugin marketplace

Settings → **Plugin marketplace**. Browse the bundled summary plugin or register trusted lazy modules in marketplace with { id, title, permission: "summary" | "trace", load: () => import("./Report") }. The default React export receives rows. Summary rows contain ID, duration and outcome. Trace adds steps and result. Review access, enable a module, then remove to unmount. Installation is scoped to the current recorder. Plugins run in the page and must be trusted. No remote scripts are downloaded by URL.

Verify with `bun run test:unit test/next55.test.tsx`.

### 56. Adaptive workspace

Overview → **Adaptive workspace**. Open this workspace and enable Follow workload. The most recent five calls choose debugging on errors, performance on slow calls, testing for trace work and monitoring otherwise. Author mode selects draft and checks. Lock the layout before editing because a preset switch resets local pane state.

Verify with `bun run test:unit test/next56.test.tsx`.

### 57. Spotlight command center

Open Mod+K, type a substring or initials, and use the arrows to preview the highlighted command and selection. Shift+Enter queues up to six actions. Enter executes the queue and final command in order. A failure stops subsequent actions. Dismiss to cancel. Successful titles rank first on reopening within this recorder.

Verify with `bun run test:unit test/next57.test.tsx`.

### 58. Picture in picture

Overview → **Picture in picture**. Click Float monitor on browsers with Document Picture-in-Picture. The floating window subscribes to the recorder and displays counts, latest rule and status. Closing it releases the subscription. Other browsers can open the same compact view in a normal popup without always-on-top behavior.

Verify with `bun run test:unit test/next58.test.tsx`.

### 59. Timeline scrubber

Timeline → **Timeline scrubber**. Adjust the start and end handles to isolate a range in the retained buffer. Zoom the colored markers and select a frame, or loop through the range. Mint is a match, amber a fallback and coral an error. Hold recording first for a fixed range.

Verify with `bun run test:unit test/next59.test.tsx`.

### 60. Interactive onboarding

Overview → **Interactive onboarding**. Start the guided exercise and follow the highlighted controls. Execute a built-in shipping rule below its threshold, move the slider across the boundary and compare the second trace. The exercise works without host inputs. Reset repeats it without writing to the host.

Verify with `bun run test:unit test/next60.test.tsx`.

### 61. Business impact dashboard

Insights → **Business impact dashboard**. Select a rule, enter a numeric input path and specify the rate and fixed contribution per match. A 0.15 rate models a 15% discount. Totals exclude errors, overrides and nonnumeric amounts. Negative values represent costs. The match rate includes all successful decisions. Figures describe recorded traffic only.

Verify with `bun run test:unit test/next61.test.tsx`.

### 62. Rule cost calculator

Performance → **Rule cost calculator**. Enter prices per million calls, elapsed second and Fact invocation in a single currency. The calculation uses observed wall time, not billed CPU. Parallel calls are counted individually. Results are per-rule estimates, without volume tiers or taxes.

Verify with `bun run test:unit test/next62.test.tsx`.

### 63. Cohort analysis

Insights → **Cohort analysis**. Group the selected rule's eligible decisions by a recorded input path such as member or order.type. Use non-sensitive dimensions only. Each bar reports matches over the group's eligible calls. Unavailable or compound fields share an Unknown group.

Verify with `bun run test:unit test/next63.test.tsx`.

### 64. Decision funnel

Insights → **Decision funnel**. Enter comma-separated rule IDs in execution order. Each correlation ID counts as one journey. A stage advances only on its first matching call if successful. Missing stages, errors and fallbacks stop progression. Uncorrelated runs are excluded.

Verify with `bun run test:unit test/next64.test.tsx`.

### 65. Business forecast

Insights → **Business forecast**. Edit a candidate, choose the order amount field and the fraction paid per successful decision. Compare historical and candidate match rates, eligible cases and modeled costs for the last 500 calls. Skipped calls include missing amounts, overrides, masked data and replay errors. This is a fixed-sample comparison with no behavioral forecast.

Verify with `bun run test:unit test/next65.test.tsx`.

### 66. Remote debugging hub

Sessions → **Remote debugging hub**. Configure remotes as an array of { name, endpoint, token: async () => shortLivedToken }. Each endpoint must be a same-origin HTTPS route (or local loopback) that validates the token and proxies an authorized service. Return { rows: [{ id, duration, passed, error }] } with at most 200 rows. Connect fetches immediately and polls every five seconds. Stop aborts requests. No raw inputs, credentials or remote commands are retained.

Verify with `bun run test:unit test/next66.test.tsx`.

### 67. Multi-tenant inspector

Import createTenantInspector from the tenants entry in a trusted server. Supply a Map of tenant IDs to { limit, rules: ["ship"] } policies and an asynchronous authorize(request) callback returning the verified tenant ID. Call push(tenant, row) from a trusted tenant-scoped evaluation callback. Mount handle as a GET route for Remote debugging hub. The server never uses query or body tenant IDs. Each tenant has a separate bounded summary buffer, rule allowlist and report. Use purge(id) to discard that buffer. Never attach a global recorder to multiple tenants without server-side attribution.

Verify with `bun run test:unit test/next67.test.tsx`.

### 68. Read-only production observability

Use observeMetrics from @usex/rule-engine-devtools/observe without mounting the development dock. Pass { sampleRate: 0.01, maxPerMinute: 60, limit: 100 } then read observer.snapshot() and call observer.destroy() on shutdown. Only rounded durations, mode, cache state and error flags are stored. No definitions, operands, identifiers, event objects or output values leave the callback. Sampling and a per-minute cap bound retention, but the engine still incurs diagnostics overhead. Measure on representative workloads before rollout.

Verify with `bun run test:unit test/next68.test.tsx`.

### 69. Incident investigation

Sessions → **Incident investigation**. Choose an anchor decision and a time window in seconds. Switch between all nearby calls and the active correlation ID. Expand the incident timeline for timings, failed paths, errors and revision transitions. Add the investigation summary, review and save a local JSON report. IDs and narrative may be sensitive. Inputs and outputs are excluded.

Verify with `bun run test:unit test/next69.test.tsx`.

### 70. Decision health center

Overview → **Decision health center**. Adjust the latency budget and weight sliders. Performance is the percentage within budget. Reliability counts non-error calls. Coverage measures visited leaf paths across registered revisions. Maintainability uses the complexity score. Consistency measures agreement with the first outcome for comparable repeated inputs. Missing metrics are excluded from the weighted average. Zero total weight produces no score. Warnings below 90 suggest the next tool. Scores summarize the retained sample only.

Verify with `bun run test:unit test/next70.test.tsx`.
