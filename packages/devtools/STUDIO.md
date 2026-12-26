# Rule DevTools studio

Open the floating dock with Alt R. Select a rule and use the secondary navigation below the tab bar. Ctrl or Command K also finds tools by name. Return to the tab's main view using its first button. Work only with trusted development rules and synthetic data. Input-dependent tools need recording.captureInputs or an explicit draft. A masked value is not a replayable secret. Simulations use an isolated evaluator with no application providers or mutations.

Use the numbered tool strip to change views. The grid button expands it to show every tool for the current tab. The first button restores the main view. Tools that edit a fixture, note or shareable draft keep the selected run while new calls arrive. Choose another run to change that context. Result cards summarize up to 25 rows, with complete JSON available under Full result JSON. Coverage rings distinguish visited checks, distinct operators and paths that have produced both outcomes.

The catalog has 65 tool views. Execution flash, Dynamic Island, mini widgets, workspace presets and OpenTelemetry are integrated features. The Assistant tab is available only with a configured provider. Run `bun run test:unit studio.test` to mount each view with an empty recorder and a recorded decision.

### 1. Why not?

Rules → **Why not?**. Review failed comparisons with captured actual and expected values. Find a verified alternative tests up to 128 single-field edits at literal, numeric ±1 and boolean boundaries, preferring the smallest numeric change. This is a bounded search, not proof of global minimality. Replace redacted inputs first.

Verify with `bun run test:unit test/plan01.test.tsx`.

### 2. Fix input

Playground → **Fix input**. Choose a fallback, then press Fix draft to replace the draft input with a verified candidate. The original captured row is unchanged. Review the diff, edit the draft and run again, or reset to the original.

Verify with `bun run test:unit test/plan02.test.tsx`.

### 3. Reverse debugging

Debugger → **Reverse debugging**. Start at the final decision. Backtrack shows the preceding recorded comparison or group with its operands. Return to outcome resets the cursor. Skipped checks, expired runs and unrecorded operands cannot be recovered.

Verify with `bun run test:unit test/plan03.test.tsx`.

### 4. Conditional watches

Debugger → **Conditional watches**. Enter a constraint using a captured input path, operator and value. Arm to scan the last 50 rows and follow new inputs, even after switching views. A match triggers a notification. Disarm to remove the watch. Configuration can supply multiple constraints through watches. Runs without captured inputs are ignored.

Verify with `bun run test:unit test/plan04.test.tsx`.

### 5. Debug snapshots

Debugger → **Debug snapshots**. Press Save snapshot on the debugger toolbar. Select a saved row here to restore its frame, speed, graph, condition and breakpoint against a copy of the captured data. Retains the latest 20 snapshots per recorder in memory. Delete copies explicitly or destroy the recorder.

Verify with `bun run test:unit test/plan05.test.tsx`.

### 6. Rule galaxy

Overview → **Rule galaxy**. Drag to pan and use − or + to zoom. Filter by group. Select a star to inspect its rule. Size follows retained calls, color follows the latest result, and thicker edges indicate more shared fields. The newest run pulses. Up to 80 rules per group view.

Verify with `bun run test:unit test/plan06.test.tsx`.

### 7. Live data flow

Overview → **Live data flow**. Inspect the selected call from captured input through mutation, resolved providers, comparisons and outcome. Select a stage to see its payload. A new execution animates the stage rail. Unknown input and skipped work are labelled.

Verify with `bun run test:unit test/plan07.test.tsx`.

### 8. Dependency matrix

Insights → **Dependency matrix**. Rows represent rule IDs. Columns include both compared fields and right-hand references. Select a row to open its rule. The grid scrolls horizontally for large models.

Verify with `bun run test:unit test/plan08.test.tsx`.

### 9. Blast radius

Insights → **Blast radius**. Enter a field or rule ID to find direct field consumers and rules sharing fields with a selected rule. Counts include retained runs, policy groups and marked elements currently in the document. Supply test names per rule in linkedTests. Results describe potential impact, not a guarantee of change.

Verify with `bun run test:unit test/plan09.test.tsx`.

### 10. Decision heatmap

Insights → **Decision heatmap**. Open the selected revision as a graph. Node badges show visits, accumulated time and outcome coverage. Red means never visited or over budget, amber means one outcome, and mint means both. Nested timings overlap.

Verify with `bun run test:unit test/plan10.test.tsx`.

### 11. Time machine

Timeline → **Time machine**. Scrub retained calls in completion order or play them at half-second intervals. Inspect opens the exact event. Provide a synchronous captureState callback with captureInputs enabled to include a masked application snapshot at evaluation start. Scrubbing never writes back into the app.

Verify with `bun run test:unit test/plan11.test.tsx`.

### 12. Alternative timelines

Playground → **Alternative timelines**. Start from the selected input. Edit the array to try up to 100 possible futures. Compare each decision, its value, path and changed input fields against the selected baseline. Invalid scenarios are reported separately.

Verify with `bun run test:unit test/plan12.test.tsx`.

### 13. Scenario branches

Playground → **Scenario branches**. Select a parent, edit a copy and fork. Each branch stores its own immutable input and rule version in this view. Select any node to revisit it or execute the active draft. Switching views discards the tree.

Verify with `bun run test:unit test/plan13.test.tsx`.

### 14. Batch simulation

Playground → **Batch simulation**. Paste a JSON array or headered CSV. Numbers and true/false in CSV become typed values. Simulate up to 10,000 rows or 4 MiB. Results include outcome counts, elapsed time and the first 25 errors. Work yields between chunks.

Verify with `bun run test:unit test/plan14.test.tsx`.

### 15. Virtual clock

Playground → **Virtual clock**. Pick a local date and time and set an explicit UTC offset such as +03:30. Simulation rewrites the six date-now comparisons on a cloned rule to use that instant and adds clock.now to the input. Supply the correct seasonal offset. Provider clocks and system time stay unchanged.

Verify with `bun run test:unit test/plan15.test.tsx`.

### 16. Rule X-ray

Rules → **Rule X-ray**. Enable the overlay to see all visible elements marked with data-rule-id and their most recent recorded decision. Select a label to open its rule. Scroll, resize and DOM updates reposition labels. Hide overlays or unmount to remove them. inspector.xray enables this initially.

Verify with `bun run test:unit test/plan16.test.tsx`.

### 17. Live overrides

Rules → **Live overrides**. Development clients only. Set allowOverrides to true behind your build-time development flag. Force a boolean match or fallback on a named policy with tools.override(id, true) or use the controls here. Pass undefined to restore. Applies after successful evaluate and compiled calls, including cached and batch results. Values become booleans. Original checks still run, caches stay intact, and overridden rows are labelled. Never enable on authorization or production paths.

Verify with `bun run test:unit test/plan17.test.tsx`.

### 18. Component map

Rules → **Component map**. Spread bindComponent('Checkout','shipping','react') on a JSX element or use v-bind in Vue. Angular and Svelte can call markComponent(element, name, id, framework) from /adapters and run its returned cleanup on teardown. The view tracks marked nodes and opens their registered rule. Disable with inspector.componentMapping set to false.

Verify with `bun run test:unit test/plan18.test.tsx`.

### 19. Execution flash

Set inspector.executionFlash to true. A matched rule briefly outlines its bound elements in mint, a fallback in gold and an error in rose. Reduced-motion mode skips flashes. The Web Animations API leaves existing styles untouched.

Verify with `bun run test:unit test/plan19.test.tsx`.

### 20. Hidden elements

Rules → **Hidden elements**. For conditional rendering register inspector.bindings with entries such as { id: 'ship', component: 'Checkout', visibleWhen: true }. Mounted controls carrying data-rule-id are checked for disabled or hidden ancestors. Unmounted entries show the expected visibility and last failed comparisons. A binding is necessary to infer the intended condition.

Verify with `bun run test:unit test/plan20.test.tsx`.

### 21. Flame explorer

Performance → **Flame explorer**. Set the start and end percentages to zoom into reconstructed trace time. Click a span to see inclusive and self time or zoom into it. Self time subtracts direct child durations once, clamped to zero for coarse clocks. Positions are inferred from postorder events.

Verify with `bun run test:unit test/plan21.test.tsx`.

### 22. Performance budgets

Performance → **Performance budgets**. Configure performance.budgets with execution, batch and facts as numbers in milliseconds or strings like '5ms'. Each fact is compared individually. Warnings appear when a limit is exceeded. Batch timing is measured once per call. Leave a key unset to disable it.

Verify with `bun run test:unit test/plan22.test.tsx`.

### 23. Memory profiler

Performance → **Memory profiler**. Take repeated samples to compare UTF-8 bytes of the retained history, policies and cache-hit rows, plus page heap if exposed by your browser. Measurements are serialized sizes, not engine heap allocations. Retains 32 samples while open.

Verify with `bun run test:unit test/plan23.test.tsx`.

### 24. Optimization suggestions

Performance → **Optimization suggestions**. Review measured failure rates and cost per comparison. For flat AND gates the highest failure-per-millisecond check is a candidate to move earlier. Suggestions also flag expensive providers and repeated captured inputs. Only reorder independent, pure checks. Benchmark before deploying.

Verify with `bun run test:unit test/plan24.test.tsx`.

### 25. Benchmark arena

Performance → **Benchmark arena**. Run a warmed same-input benchmark in the current browser. Compare evaluator, compiled plan, local memoized result and incremental trace using mean and P95 milliseconds. The local hit includes key serialization. Numbers exclude application I/O, mutations and plan construction. Coarse clocks may report zero.

Verify with `bun run test:unit test/plan25.test.tsx`.

### 26. Dead rules

Insights → **Dead rules**. Edit finite input domains as field paths mapped to nonempty arrays. Scan all registered rules against up to 1,000 combinations. A rule is marked never matched only after every input returned a fallback. Errors are inconclusive. The finding applies only to the supplied domain.

Verify with `bun run test:unit test/plan26.test.tsx`.

### 27. Unreachable branches

Insights → **Unreachable branches**. Provide finite domains for the selected policy. Compare every route, gate and leaf with the recorded traversal of each combination. Never visited indicates short circuit or earlier priority within this domain. Never true distinguishes evaluated conditions that failed every time.

Verify with `bun run test:unit test/plan27.test.tsx`.

### 28. Semantic duplicates

Insights → **Semantic duplicates**. Choose domains covering all fields. Group rule IDs by ordered decisions, output payloads and messages across the domain, ignoring JSON object key order. Only groups with two or more IDs appear. If evaluation fails the analysis stops.

Verify with `bun run test:unit test/plan28.test.tsx`.

### 29. Contradictions

Insights → **Contradictions**. Combine structural conflict reports with a pairwise scan of selected domains. Reports mutually exclusive policies and the first input where co-matching policies produce different outputs. Review intent since disjoint policies can be deliberate.

Verify with `bun run test:unit test/plan29.test.tsx`.

### 30. Complexity score

Insights → **Complexity score**. Each comparison adds one point, each gate adds two, and nesting adds one per additional gate level per check. Maintainability is 100 minus twice the cost, floored at zero. Coverage counts visited checks of this revision. Timing counts completed calls inside the slow threshold. Unobserved measures display as unknown.

Verify with `bun run test:unit test/plan30.test.tsx`.

### 31. Record as test

Sessions → **Record as test**. Select a completed call with captured input. The fixture uses resolved input and recorded @fact comparisons. Edit the expected decision and optionally include value or message. Save it for the visual runner or copy the generated Vitest case. Unrecorded values stay absent. Cases are in memory for this recorder only.

Verify with `bun run test:unit test/plan31.test.tsx`.

### 32. Visual test runner

Sessions → **Visual test runner**. Add fixtures with Record as test, then run all saved cases in sequence. Results update row by row with expected and received values. Providers use recorded stubs. Clear suite deletes the recorder’s cases. Dismiss this view to leave results.

Verify with `bun run test:unit test/plan32.test.tsx`.

### 33. Mutation testing

Sessions → **Mutation testing**. Choose a rule and save passing fixtures for its selected revision. Test comparator inversions and numeric boundary shifts one at a time. Survived means all assertions still pass. Baseline failures stop the test. Invalid or failing evaluations are listed separately.

Verify with `bun run test:unit test/plan33.test.tsx`.

### 34. Property testing

Playground → **Property testing**. Use fast-check to generate 100 repeatable inputs from flat string, boolean or integer fields with optional min/max bounds. Set expectedPass to a boolean for an invariant, or omit it to check repeatability. Seed 42 and a shrunk counterexample are returned on failure.

Verify with `bun run test:unit test/plan34.test.tsx`.

### 35. Guided coverage

Insights → **Guided coverage**. Supply finite domains. Generate a compact greedy suite by selecting the input with the most unseen path/outcome pairs on each pass. The initial coverage comes from retained completed runs of this revision. Copy the generated inputs and expected results into a scenario suite.

Verify with `bun run test:unit test/plan35.test.tsx`.

### 36. Local history

Rules → **Local history**. Set history to { maxVersions: 50, maxBytes: 2000000 } for automatic IndexedDB snapshots on completed events. Manual Save also works without automatic recording. Only masked definitions are stored per origin. Oldest revisions are evicted first. List, copy or delete all saved definitions here. Private browsing may disable storage.

Verify with `bun run test:unit test/plan36.test.tsx`.

### 37. Visual rule diff

Rules → **Visual rule diff**. Edit the candidate or load a saved revision. Two graphs show removed, added and changed nodes. Matching leaf signatures at different paths are marked Moved. Repeated identical leaves can have ambiguous origins. Invalid candidates stay in the editor.

Verify with `bun run test:unit test/plan37.test.tsx`.

### 38. Semantic diff

Rules → **Semantic diff**. Edit the candidate, then enumerate the desired finite domains. Compare decision flags, returned values and messages. The report lists concrete counterexamples, capped at 25, and counts all differences. No differences only applies to this domain.

Verify with `bun run test:unit test/plan38.test.tsx`.

### 39. Shadow evaluation

Playground → **Shadow evaluation**. Enable captureInputs. Edit a candidate and start watching the selected rule. The current and candidate definitions run independently on each newly recorded resolved input for this revision. The application result is unaffected. Stop or leave the view to detach. Up to 50 reports are shown.

Verify with `bun run test:unit test/plan39.test.tsx`.

### 40. Version impact

Insights → **Version impact**. Evaluate the proposed version against retained inputs with the same stable ID. Compare against recorded decisions across revisions. Missing data, previous failures and candidate errors count separately. Changed rate uses only comparable outcomes.

Verify with `bun run test:unit test/plan40.test.tsx`.

### 41. Context chat

Assistant → **Context chat**. Configure assistant on the client and a trusted server provider. Select trace, recent decisions or errors explicitly. Review the payload including the current rule, question and up to four previous exchanges, then send. Context excludes raw input, stack and source paths. Clear removes the in-view transcript.

Verify with `bun run test:unit test/plan41.test.tsx`.

### 42. Natural language drafts

Assistant → **Natural language drafts**. Describe a rule in Persian, English or another model-supported language. Send only the description. The server action Draft uses draftRule and the client validates the response. Review and copy the candidate before testing. No generated rule runs automatically.

Verify with `bun run test:unit test/plan42.test.tsx`.

### 43. Root cause analysis

Assistant → **Root cause analysis**. Review up to 20 failed and fallback calls for the selected revision. Only error types, failed paths, checking metadata and the masked policy are sent. The assistant is asked for evidence, uncertainty and reproducible checks. Responses are hypotheses.

Verify with `bun run test:unit test/plan43.test.tsx`.

### 44. AI performance advisor

Assistant → **AI performance advisor**. Review aggregated timings and a masked rule. Ask for an optimization draft. Load its validated response, inspect it and explicitly benchmark current and proposed rules on one local input. Measurements and validation do not prove equivalence.

Verify with `bun run test:unit test/plan44.test.tsx`.

### 45. AI rule review

Assistant → **AI rule review**. Paste a valid candidate and review the outbound diff and both definitions. Submit for a review of priority, boundaries, fallback behavior, regressions and missing tests. No input history is sent and no edits are applied.

Verify with `bun run test:unit test/plan45.test.tsx`.

### 46. Dynamic Island

Choose dock.variant 'dynamic-island'. The launcher switches to a transient error or slow-call preview using performance.slowThreshold. Click to inspect, or wait four seconds for the compact status. Set dock.adaptive false to keep the compact shape. The checkout demo uses the new variant.

Verify with `bun run test:unit test/plan46.test.tsx`.

### 47. Mini widgets

Set dock.widgets to an array of 'runs', 'errors', 'latency', 'cache' and 'watched'. Add dock.watchedIds for rule-level counters. The collapsible widget tray stays visible while the main panel is closed. Latency uses the last 16 calls.

Verify with `bun run test:unit test/plan47.test.tsx`.

### 48. Split workspace

Overview → **Split workspace**. Open this view or start here with workspace.splitView true. Toggle pane buttons, drag titles to exchange positions or click a title to move it to the front. Adjust the divider with the slider. Narrow panes stack automatically. All panes share the selected execution.

Verify with `bun run test:unit test/plan48.test.tsx`.

### 49. Workspace presets

In Overview → Split workspace, select debugging, performance, testing, authoring, monitoring or minimal. Set workspace.preset and workspace.splitView for startup. With workspace.rememberLayout enabled, custom pane order and divider size persist separately for each preset in localStorage. Restore resets the active preset.

Verify with `bun run test:unit test/plan49.test.tsx`.

### 50. Theme studio

Settings → **Theme studio**. Choose an accent color, typeface, glass treatment and motion with immediate dock preview. Open Export appearance to copy the config. Reset clears the preview. System reduced motion still wins. Font options use system families and require no network requests.

Verify with `bun run test:unit test/plan50.test.tsx`.

### 51. Distributed traces

Timeline → **Distributed traces**. Provide correlationId(input) on each recorder to return the same opaque request ID at evaluation start. Forward that ID to participating services using your application context. Server and worker session transfers preserve it. Select a group to inspect calls in timestamp order. Cross-device ordering depends on synchronized clocks. Never use credentials as IDs.

Verify with `bun run test:unit test/plan51.test.tsx`.

### 52. Network requests

Timeline → **Network requests**. Wrap a same-origin development request with tracedFetch(tools, id, request) from /mount. The helper adds X-Rule-Trace for your server to propagate and rejects cross-origin URLs and redirects. It records method, pathname, status and elapsed time only, keeping at most 200 entries. Do not include private data in URL paths. Select a linked execution to inspect it.

Verify with `bun run test:unit test/plan52.test.tsx`.

### 53. Fact providers

Performance → **Fact providers**. Review provider duration, consuming constraint paths, observed per-call reuse and error location. Configure factDependencies as a map from provider name to upstream names. Reuse is inferred from repeated reads versus provider invocations. Cached decisions may have no provider events.

Verify with `bun run test:unit test/plan53.test.tsx`.

### 54. Fact mocking

Playground → **Fact mocking**. Enter a JSON map of provider names without the @fact prefix. For example { "credit": 850 }. The isolated trace uses these fixed responses and the editable input. Missing providers produce an error instead of contacting application services.

Verify with `bun run test:unit test/plan54.test.tsx`.

### 55. Environment comparison

Timeline → **Environment comparison**. Import trusted exported sessions from other environments or connect the local backend. For the selected rule, compare calls sharing a correlation ID or identical captured inputs across environments. Review output, revision and timing changes. Missing inputs without IDs are excluded. This does not open a staging connection.

Verify with `bun run test:unit test/plan55.test.tsx`.

### 56. Share session

Sessions → **Share session**. Select the current run or the entire buffer, then prepare a frozen preview. The default read-only summary uses anonymous run numbers, timings, outcomes and step kinds. Turn on Rule definitions to create a version 1 file for Sessions → Import. This exposes identifiers, names, field paths and literals. Inputs and outputs are separate opt-ins. Source, stacks, annotations and application metadata are excluded. Review the exact JSON before downloading it locally. Nothing uploads automatically.

Verify with `bun run test:unit test/plan56.test.tsx`.

### 57. Offline report

Sessions → **Offline report**. Save a single HTML document. Open it offline, filter by name, environment or status, then expand a row to inspect step timings. Includes names, field paths and timings. Excludes values, rule JSON, note text and error bodies. No external resources are required. If scripts are blocked, all expandable rows remain readable.

Verify with `bun run test:unit test/plan57.test.tsx`.

### 58. Trace notes

Debugger → **Trace notes**. Select a run, choose the whole decision or a specific step and save up to 2,000 characters. Save blank text to delete it. Jump between annotated runs from the index. Notes appear in Rules and travel with ordinary session JSON, but are omitted by Share session. Keep secrets out of notes. The buffer limit, clear and disposal remove local notes.

Verify with `bun run test:unit test/plan58.test.tsx`.

### 59. GitHub issue

Sessions → **GitHub issue**. Select a decision and edit the Markdown draft. It includes a checklist, captured status, environment, timings, a place for expected behavior and an anonymous summary. Rule names and environment labels are visible. Review then save the file. Attach a reviewed session manually if needed. No repository connection, GitHub token or publication is involved.

Verify with `bun run test:unit test/plan59.test.tsx`.

### 60. Reproduction playground

Playground → **Reproduction playground**. Choose a successful, unmodified run with input capture enabled. Review the fixture and save the ZIP. Unzip into an empty directory, run npm install, then npm test. Edit fixture.json and run npm run watch for live replay. The project includes captured values and observed fact stubs. Redaction, unavailable custom operators, the engine version and uncaptured providers can affect reproduction. Review files before sharing.

Verify with `bun run test:unit test/plan60.test.tsx`.

### 61. Open in IDE

Rules → **Open in IDE**. Register a trusted source such as src/cart.ts:14:2 and set ide.root to the absolute project directory, for example /work/shop. Paths starting in / are project-relative unless already under that root. Click a link for VS Code, Cursor or WebStorm. The OS needs the matching protocol handler. Parent traversal, remote schemes and malformed paths are refused. Use openEditor for a custom integration. Imported recordings omit source.

Verify with `bun run test:unit test/plan61.test.tsx`.

### 62. Source mapping

Rules → **Source mapping**. Set discovery.captureSource to true and supply sourceMaps keyed by the generated URL or pathname, e.g. sourceMaps: { "/app.js": mapJSON }. Maps may be JSON strings or parsed source maps. Stack frames are translated automatically using one-based display positions. A registered file (including Vite JSON globs) appears as the definition. Use openEditor to open trusted mapped locations. Maps remain local. Missing or invalid maps leave the raw frame visible. Avoid embedding production source maps.

Verify with `bun run test:unit test/plan62.test.tsx`.

### 63. Rule console

Debugger → **Rule console**. Type rules.list(), rules.inspect("id"), rules.explain("id"), rules.profile("id") or rules.compare("revisionA","revisionB"). Use a suggestion or Tab to complete a prefix, Enter to submit and Up/Down to revisit the last 30 local commands. Compare uses the latest buffered run for each revision. Profile aggregates retained calls. The parser accepts JSON strings and read-only commands only.

Verify with `bun run test:unit test/plan63.test.tsx`.

### 64. Decision query

Timeline → **Decision query**. Use duration > 5ms AND status = failed or combine clauses with spaces. Supported keys are id, name, environment, group, cache, field, operator, status (passed, failed, error), has:error and duration. Quote names containing spaces. Use : for case-insensitive substring matching, = or != for exact comparisons and numeric operators for milliseconds. Click one of the newest 200 hits to inspect it.

Verify with `bun run test:unit test/plan64.test.tsx`.

### 65. Keyboard shortcuts

Settings → **Keyboard shortcuts**. With the panel open press Alt+ArrowLeft or Alt+ArrowRight to cycle visible tabs and Alt+ArrowUp or Alt+ArrowDown for runs. Set shortcuts.previousTab, nextTab, previousRun or nextRun to remap. Map keys to studio titles with shortcuts.actions, for example { "Alt+J": "Decision query" }. Use Mod for Ctrl or Command. Navigation and tools ignore editable targets, repeats and hidden tabs. The existing toggle, pause and search chords are also listed here.

Verify with `bun run test:unit test/plan65.test.tsx`.

### 66. OpenTelemetry integration

Import telemetryPlugin from @usex/rule-engine-devtools/mount and pass plugins: [telemetryPlugin({ tracer, meter })] using your configured OpenTelemetry API instances. Each newly buffered decision (including imports) emits a rule.evaluate span, a rule.executions counter and a rule.duration histogram in ms. Error messages, values, names and inputs are excluded. Rule IDs appear only on spans. Configure sampling, exporter and shutdown in the host SDK.

Verify with `bun run test:unit test/plan66.test.tsx`.

### 67. Anomaly detection

Insights → **Anomaly detection**. Select a rule with at least ten calls in the same revision and environment. Compare the latest two equally sized windows (5–50 calls each). Alerts mark pass or error rate movement of 20 percentage points, doubled median latency, and numeric top-level input medians moving by at least 50% of the baseline magnitude (floor 1). Missing values are excluded. This heuristic signals investigation, not statistical significance.

Verify with `bun run test:unit test/plan67.test.tsx`.

### 68. Privacy inspector

Sessions → **Privacy inspector**. Review the selected run before sharing. Capture status differentiates disabled data from absent values. The scanner shows paths for existing redaction markers and potentially exposed sensitive keys, email addresses, bearer tokens and long digit sequences. It never echoes detected values. Warnings also appear in Share session and Assistant. Set privacy.redact before capture for additional keys or paths. The scanner is advisory and cannot guarantee anonymization.

Verify with `bun run test:unit test/plan68.test.tsx`.

### 69. Audit timeline

Timeline → **Audit timeline**. Review the latest 300 recorder actions in reverse order. Pause, resume, clear, appended recordings, overrides, preferences, sandbox starts, notes and local version writes are represented by time and action type only. Automatic history saves report after IndexedDB commits. Clearing decisions retains this log. Destroying the recorder removes it. Audit data is local, ephemeral and excluded from session export. It is not a tamper-proof compliance record.

Verify with `bun run test:unit test/plan69.test.tsx`.

### 70. CI quality gates

Insights → **CI quality gates**. Edit the thresholds and run against a snapshot of the buffer, grouped by rule ID and revision. Coverage is the percentage of visited leaf paths. Reachability requires a passing observation per group and leaf in this sample. Contradictions come from detectConflicts. Duration is the slowest buffered call. Mutation uses captured input and fact stubs, excludes invalid mutants and fails closed if no valid mutation exists. Omit minimumMutationScore if inputs are unavailable. Invalid thresholds, errored calls, overrides and empty recordings cannot silently pass. Use trusted recordings and review version compatibility.

Save this as quality.mjs and run `node quality.mjs` after the test job generates a version 1 session file. An uncaught assertion exits nonzero. Use evaluateQuality instead of assertQuality to inspect failures without throwing.

```js
import { readFileSync } from "node:fs";
import { assertQuality, readSession } from "@usex/rule-engine-devtools/quality";
const runs = readSession(readFileSync("session.json", "utf8"));
console.table(
  await assertQuality(runs, {
    minimumCoverage: 90,
    maximumComplexity: 15,
    maximumExecutionTime: "5ms",
    allowUnreachableBranches: false,
    allowContradictions: false,
    minimumMutationScore: 80,
  }),
);
```

Verify with `bun run test:unit test/plan70.test.tsx`.
