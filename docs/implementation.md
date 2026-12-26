# Implementation and verification

This guide covers the workspace implementation and its verification. Use the local packages together. The release scripts still publish only the original packages. No registry publication, public deployment or external service configuration is implied.

## Phase 0 — Compatibility baseline

Use Bun from the repository root. Install from the lockfile, build the public core declarations before checking the React packages and run the workspace suites.

```sh
bun install --frozen-lockfile
bun run build
bun run test:types
bun run test:unit
bun run test:package
bun run format:check
bun run lint
```

For a fast compatibility check run `cd packages/core && bun run test:unit test/compatibility.spec.ts`. The two ordered thresholds 90 and 60 intentionally overlap. A score of 91 selects the first route, 90 selects the second and 60 returns the default with a false pass flag. Single and batch results must agree. Malformed groups must reject before evaluation. New diagnostics must be opt-in and preserve these outcomes.

## Feature and test index

Open the linked package guide for API usage, examples and limitations. The tests link to the source fixtures. To isolate a phase, change into its workspace and pass the test path relative to that workspace to `bun run test:unit`.

| Phase  | Feature                                                                                                             | Guide                                          | Tests                                                         |
| ------ | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| 0      | Compatibility                                                                                                       | [core](../packages/core/README.md)             | [Source](../packages/core/test/compatibility.spec.ts)         |
| 1      | Opt-in execution trace                                                                                              | [core](../packages/core/README.md)             | [Source](../packages/core/test/trace.spec.ts)                 |
| 2      | Live decision overlay                                                                                               | [visualizer](../packages/visualizer/README.md) | [Source](../packages/visualizer/tests/decision-graph.test.ts) |
| 3      | Scenario runner                                                                                                     | [testing](../packages/testing/README.md)       | [Source](../packages/testing/test/suite.test.ts)              |
| 4      | Conflicts and shadowing                                                                                             | [core](../packages/core/README.md)             | [Source](../packages/core/test/conflicts.spec.ts)             |
| 5      | Decision tables                                                                                                     | [builder](../packages/builder/README.md)       | [Source](../packages/builder/tests/table.test.tsx)            |
| 6      | What-if simulation                                                                                                  | [visualizer](../packages/visualizer/README.md) | [Source](../packages/visualizer/tests/what-if.test.ts)        |
| 7A     | Async operators                                                                                                     | [core](../packages/core/README.md)             | [Source](../packages/core/test/async.spec.ts)                 |
| 7B     | Lazy facts                                                                                                          | [core](../packages/core/README.md)             | [Source](../packages/core/test/facts.spec.ts)                 |
| 8      | Local playground and share links                                                                                    | [playground](../apps/playground/README.md)     | [Source](../apps/playground/draft.test.ts)                    |
| 9      | Execution explanations                                                                                              | [core](../packages/core/README.md)             | [Source](../packages/core/test/explain.spec.ts)               |
| 10     | Reusable evaluation plans                                                                                           | [core](../packages/core/README.md)             | [Source](../packages/core/test/compile.spec.ts)               |
| 11     | Nest module, policy guard and pipe                                                                                  | [nestjs](../packages/nestjs/README.md)         | [Source](../packages/nestjs/test/nest.test.ts)                |
| 12     | MCP validation, execution and explanations                                                                          | [mcp](../packages/mcp/README.md)               | [Source](../packages/mcp/test/server.test.ts)                 |
| 13     | AI drafts, descriptions, editing, simplification, tests, conflict explanations, document text and recommendations   | [ai](../packages/ai/README.md)                 | [Source](../packages/ai/test/ai.test.ts)                      |
| 13C    | Interactive proposal review                                                                                         | [builder](../packages/builder/README.md)       | [Source](../packages/builder/tests/assistant.test.tsx)        |
| 14     | Local revisions and rollback                                                                                        | [versions](../packages/versions/README.md)     | [Source](../packages/versions/test/history.test.ts)           |
| 15     | Graph editing                                                                                                       | [visualizer](../packages/visualizer/README.md) | [Source](../packages/visualizer/tests/editor.test.ts)         |
| 16     | Priority, strategies, chaining, references, scoring, event windows, derived fields, unknown values and scheduling   | [core](../packages/core/README.md)             | [Source](../packages/core/test/policies.spec.ts)              |
| 17A–C  | Stepping, breakpoints and replay                                                                                    | [visualizer](../packages/visualizer/README.md) | [Source](../packages/visualizer/tests/debugger.test.tsx)      |
| 17D–I  | Heatmap, coverage, diff, SVG, PNG, PDF, Mermaid, dependencies and statistics                                        | [visualizer](../packages/visualizer/README.md) | [Source](../packages/visualizer/tests/reports.test.ts)        |
| 18     | Schema fields, suggestions, templates, blocks, bulk changes, notes, collaboration, localization, preview and advice | [builder](../packages/builder/README.md)       | [Source](../packages/builder/tests/authoring.test.tsx)        |
| 19     | Generated cases, boundaries, coverage, regression, impact, shadow mode, lint, datasets and mutation testing         | [testing](../packages/testing/README.md)       | [Source](../packages/testing/test/suite.test.ts)              |
| 20     | Approvals, authorship, roles, tenants, environments, experiments, rollouts, signatures, telemetry and log filtering | [versions](../packages/versions/README.md)     | [Source](../packages/versions/test/history.test.ts)           |
| 21     | Optional geographic, decimal, calendar, IP, array, statistical, text, semver, JSON and Iranian checks               | [operators](../packages/operators/README.md)   | [Source](../packages/operators/test/features.test.ts)         |
| 22     | Command-line interface                                                                                              | [cli](../packages/cli/README.md)               | [Source](../packages/cli/test/features.test.ts)               |
| 22     | React hook                                                                                                          | [react](../packages/react/README.md)           | [Source](../packages/react/test/features.test.ts)             |
| 22     | Vue composable                                                                                                      | [vue](../packages/vue/README.md)               | [Source](../packages/vue/test/features.test.ts)               |
| 22     | Zod bridge                                                                                                          | [zod](../packages/zod/README.md)               | [Source](../packages/zod/test/features.test.ts)               |
| 22     | JSON Logic conversion                                                                                               | [jsonlogic](../packages/jsonlogic/README.md)   | [Source](../packages/jsonlogic/test/features.test.ts)         |
| 22     | DMN FIRST table import                                                                                              | [dmn](../packages/dmn/README.md)               | [Source](../packages/dmn/test/features.test.ts)               |
| 22     | Loopback HTTP service                                                                                               | [server](../packages/server/README.md)         | [Source](../packages/server/test/features.test.ts)            |
| 22     | Live rule discovery, floating dock, replay, profiling and sandbox                                                   | [devtools](../packages/devtools/README.md)     | [Source](../packages/devtools/test/features.test.ts)          |
| 23A, C | Integer counterfactuals and conservative duplicate removal                                                          | [core](../packages/core/README.md)             | [Source](../packages/core/test/policies.spec.ts)              |
| 23B    | Offline historical reconstruction                                                                                   | [core](../packages/core/README.md)             | [Source](../packages/core/test/facts.spec.ts)                 |

## Phases 24–31

Each entry links to its workspace guide and executable test suite. Use the local commit id with `git show` to inspect the implementation and original regression cases together. Build from the repository root before running an individual suite with `bun run --filter @usex/rule-engine-analysis test:unit`. Replace the package name with the one in its guide.

### Phase 24 — Rule analysis

| #   | Entry point          | Capability                                   | Guide                                                               | Tests                                               | Commit    |
| --- | -------------------- | -------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------- | --------- |
| 1   | `engine.incremental` | Reuse unchanged comparisons                  | [core](../packages/core/README.md#incremental-evaluation)           | [Suite](../packages/core/test/incremental.spec.ts)  | `734dcc3` |
| 2   | `partial`            | Fold known inputs into residual rules        | [analysis](../packages/analysis/README.md#partial-evaluation)       | [Suite](../packages/analysis/test/features.test.ts) | `a8b12e7` |
| 3   | `specialize`         | Specialize policies for fixed tenant inputs  | [analysis](../packages/analysis/README.md#specialization)           | [Suite](../packages/analysis/test/features.test.ts) | `fdda4db` |
| 4   | `solve`              | Solve constraints over bounded domains       | [analysis](../packages/analysis/README.md#finite-constraint-solver) | [Suite](../packages/analysis/test/features.test.ts) | `919290a` |
| 5   | `equivalent`         | Find counterexamples to policy equivalence   | [analysis](../packages/analysis/README.md#equivalence)              | [Suite](../packages/analysis/test/features.test.ts) | `0bd0824` |
| 6   | `simplify`           | Simplify boolean expressions by absorption   | [analysis](../packages/analysis/README.md#boolean-simplification)   | [Suite](../packages/analysis/test/features.test.ts) | `a3ff63a` |
| 7   | `missingFacts`       | Discover missing inputs in residual branches | [analysis](../packages/analysis/README.md#missing-facts)            | [Suite](../packages/analysis/test/features.test.ts) | `e32d469` |
| 8   | `confidence`         | Score completeness and evidence quality      | [analysis](../packages/analysis/README.md#decision-confidence)      | [Suite](../packages/analysis/test/features.test.ts) | `92292ad` |

### Phase 25 — Event processing

| #   | Entry point     | Capability                                        | Guide                                                         | Tests                                             | Commit    |
| --- | --------------- | ------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------- | --------- |
| 9   | `pattern`       | Evaluate multi-event patterns in event time       | [events](../packages/events/README.md#complex-event-patterns) | [Suite](../packages/events/test/features.test.ts) | `c77374a` |
| 10  | `stateful`      | Carry isolated state between rule decisions       | [events](../packages/events/README.md#stateful-rules)         | [Suite](../packages/events/test/features.test.ts) | `88b5848` |
| 11  | `sequence`      | Detect overlapping timed event sequences          | [events](../packages/events/README.md#ordered-sequences)      | [Suite](../packages/events/test/features.test.ts) | `172ce68` |
| 12  | `slidingWindow` | Evict expired events on rolling windows           | [events](../packages/events/README.md#sliding-window)         | [Suite](../packages/events/test/features.test.ts) | `765b252` |
| 13  | `correlate`     | Correlate events by shared keys                   | [events](../packages/events/README.md#correlation)            | [Suite](../packages/events/test/features.test.ts) | `f684aaf` |
| 14  | `absence`       | Detect missing events after deadlines             | [events](../packages/events/README.md#absence-detection)      | [Suite](../packages/events/test/features.test.ts) | `42925e4` |
| 15  | `stream`        | Stream rule decisions with backpressure           | [events](../packages/events/README.md#streaming)              | [Suite](../packages/events/test/features.test.ts) | `e5902b8` |
| 16  | `deduplicate`   | Deduplicate event ids within a retention interval | [events](../packages/events/README.md#deduplication)          | [Suite](../packages/events/test/features.test.ts) | `6bef3ed` |

### Phase 26 — Execution and budgets

| #   | Entry point      | Capability                                       | Guide                                                        | Tests                                              | Commit    |
| --- | ---------------- | ------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------- | --------- |
| 17  | `rete`           | Share RETE predicates and prefix joins           | [runtime](../packages/runtime/README.md#rete-matching)       | [Suite](../packages/runtime/test/features.test.ts) | `d2c86c1` |
| 18  | `ruleIndex`      | Index policies by mandatory equalities           | [runtime](../packages/runtime/README.md#rule-index)          | [Suite](../packages/runtime/test/features.test.ts) | `9d0d899` |
| 19  | `parallel`       | Evaluate batches in Node worker threads          | [runtime](../packages/runtime/README.md#node-worker-threads) | [Suite](../packages/runtime/test/features.test.ts) | `fb1af6e` |
| 20  | `workerDecision` | Evaluate decisions in dedicated Web Workers      | [runtime](../packages/runtime/README.md#browser-workers)     | [Suite](../packages/runtime/test/features.test.ts) | `d288cf8` |
| 21  | `distributed`    | Share decisions through Redis compatible clients | [runtime](../packages/runtime/README.md#redis-and-valkey)    | [Suite](../packages/runtime/test/features.test.ts) | `b410f41` |
| 22  | `compiledCache`  | Bound compiled plans by version and recency      | [runtime](../packages/runtime/README.md#compiled-plans)      | [Suite](../packages/runtime/test/features.test.ts) | `74e1c1e` |
| 23  | `adaptive`       | Adapt conjunction order using trace costs        | [runtime](../packages/runtime/README.md#adaptive-planning)   | [Suite](../packages/runtime/test/features.test.ts) | `90cec97` |
| 24  | `wasm`           | Compile numeric checks to WebAssembly            | [runtime](../packages/runtime/README.md#webassembly)         | [Suite](../packages/runtime/test/features.test.ts) | `c6ce5bf` |
| 25  | `memoryBound`    | Enforce per-decision payload byte budgets        | [runtime](../packages/runtime/README.md#memory-budget)       | [Suite](../packages/runtime/test/features.test.ts) | `462a6a4` |
| 26  | `bounded`        | Limit rule depth operations and elapsed time     | [runtime](../packages/runtime/README.md#execution-budgets)   | [Suite](../packages/runtime/test/features.test.ts) | `acb5db1` |

### Phase 27 — Query adapters

| #   | Entry point | Capability                                          | Guide                                                          | Tests                                            | Commit    |
| --- | ----------- | --------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------ | --------- |
| 27  | `sql`       | Generate parameterized SQL predicates               | [query](../packages/query/README.md#sql-predicates)            | [Suite](../packages/query/test/features.test.ts) | `9611c22` |
| 28  | `mongo`     | Emit MongoDB selectors and aggregation stages       | [query](../packages/query/README.md#mongodb)                   | [Suite](../packages/query/test/features.test.ts) | `6c298b7` |
| 29  | `prisma`    | Translate policies to Prisma where inputs           | [query](../packages/query/README.md#prisma)                    | [Suite](../packages/query/test/features.test.ts) | `649ab28` |
| 30  | `drizzle`   | Build Drizzle expressions from allowed columns      | [query](../packages/query/README.md#drizzle-orm)               | [Suite](../packages/query/test/features.test.ts) | `0876a84` |
| 31  | `typeorm`   | Append bound filters to TypeORM query builders      | [query](../packages/query/README.md#typeorm)                   | [Suite](../packages/query/test/features.test.ts) | `6b81740` |
| 32  | `elastic`   | Generate Elasticsearch boolean query DSL            | [query](../packages/query/README.md#elasticsearch)             | [Suite](../packages/query/test/features.test.ts) | `1ef0f27` |
| 33  | `graphql`   | Map filters to GraphQL schema variables             | [query](../packages/query/README.md#graphql)                   | [Suite](../packages/query/test/features.test.ts) | `58823ae` |
| 34  | `pushdown`  | Push down mandatory predicates with engine rechecks | [query](../packages/query/README.md#conservative-sql-pushdown) | [Suite](../packages/query/test/features.test.ts) | `2614af7` |

### Phase 28 — Action workflows

| #   | Entry point  | Capability                                         | Guide                                                        | Tests                                               | Commit    |
| --- | ------------ | -------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------- | --------- |
| 35  | `Actions`    | Dispatch registered actions from passing decisions | [workflow](../packages/workflow/README.md#action-registry)   | [Suite](../packages/workflow/test/features.test.ts) | `0ee62d1` |
| 36  | `pipeline`   | Compose serial and parallel action stages          | [workflow](../packages/workflow/README.md#pipelines)         | [Suite](../packages/workflow/test/features.test.ts) | `7ba4189` |
| 37  | `retry`      | Retry transient failures with exponential backoff  | [workflow](../packages/workflow/README.md#retries)           | [Suite](../packages/workflow/test/features.test.ts) | `f13508f` |
| 38  | `circuit`    | Protect actions with a half-open circuit breaker   | [workflow](../packages/workflow/README.md#circuit-breaker)   | [Suite](../packages/workflow/test/features.test.ts) | `ddf6f14` |
| 39  | `idempotent` | Coalesce actions by operation identity             | [workflow](../packages/workflow/README.md#idempotency)       | [Suite](../packages/workflow/test/features.test.ts) | `0d2ba81` |
| 40  | `compensate` | Compensate completed steps in reverse order        | [workflow](../packages/workflow/README.md#compensation)      | [Suite](../packages/workflow/test/features.test.ts) | `ec0acbd` |
| 41  | `approvals`  | Gate actions on authorized human decisions         | [workflow](../packages/workflow/README.md#human-approval)    | [Suite](../packages/workflow/test/features.test.ts) | `84d0589` |
| 42  | `resume`     | Resume action lists from atomic checkpoints        | [workflow](../packages/workflow/README.md#durable-execution) | [Suite](../packages/workflow/test/features.test.ts) | `e2469a8` |
| 43  | `webhook`    | Post actions to allowlisted HTTPS webhooks         | [workflow](../packages/workflow/README.md#webhook-actions)   | [Suite](../packages/workflow/test/features.test.ts) | `5048873` |
| 44  | `schedule`   | Schedule cancellable actions by delay or date      | [workflow](../packages/workflow/README.md#scheduled-actions) | [Suite](../packages/workflow/test/features.test.ts) | `ee91b6b` |

### Phase 29 — Learning and AI

| #   | Entry point     | Capability                                           | Guide                                                     | Tests                                         | Commit    |
| --- | --------------- | ---------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------- | --------- |
| 45  | `mine`          | Mine numeric decision trees from labeled examples    | [ai](../packages/ai/README.md#decision-tree-mining)       | [Suite](../packages/ai/test/features.test.ts) | `e8d9f8c` |
| 46  | `anomalies`     | Flag rare historical decision outcomes               | [ai](../packages/ai/README.md#anomaly-detection)          | [Suite](../packages/ai/test/features.test.ts) | `0d77171` |
| 47  | `drift`         | Detect pass rate drift across windows                | [ai](../packages/ai/README.md#rule-drift)                 | [Suite](../packages/ai/test/features.test.ts) | `74c0e91` |
| 48  | `semanticIndex` | Rank policy documents by embedding similarity        | [ai](../packages/ai/README.md#semantic-search)            | [Suite](../packages/ai/test/features.test.ts) | `dee8126` |
| 49  | `askPolicies`   | Ground policy answers in retrieved documents         | [ai](../packages/ai/README.md#policy-rag)                 | [Suite](../packages/ai/test/features.test.ts) | `11b85a9` |
| 50  | `migrateCode`   | Validate translated policy drafts against examples   | [ai](../packages/ai/README.md#migration-assistant)        | [Suite](../packages/ai/test/features.test.ts) | `7f6fdd0` |
| 51  | `forecast`      | Estimate policy impact by historical replay          | [ai](../packages/ai/README.md#impact-forecast)            | [Suite](../packages/ai/test/features.test.ts) | `0e3a14e` |
| 52  | `analytics`     | Compute natural language metrics over decision flags | [ai](../packages/ai/README.md#natural-language-analytics) | [Suite](../packages/ai/test/features.test.ts) | `88fa9ea` |

### Phase 30 — Development and framework integrations

| #   | Entry point      | Capability                                          | Guide                                                          | Tests                                               | Commit    |
| --- | ---------------- | --------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------- | --------- |
| 53  | `activate`       | Validate rule files in VS Code                      | [vscode](../packages/vscode/README.md#live-validation)         | [Suite](../packages/vscode/test/features.test.ts)   | `3883339` |
| 54  | `start`          | Serve diagnostics and operator completions over LSP | [lsp](../packages/lsp/README.md#language-server)               | [Suite](../packages/lsp/test/features.test.ts)      | `b540128` |
| 55  | `generate`       | Generate executable TypeScript policy modules       | [codegen](../packages/codegen/README.md#generate-typescript)   | [Suite](../packages/codegen/test/features.test.ts)  | `98d469d` |
| 56  | `valid-rule`     | Lint inline JSON rules in defineRule calls          | [eslint](../packages/eslint/README.md#eslint-flat-config)      | [Suite](../packages/eslint/test/features.test.ts)   | `e04de1d` |
| 57  | `rulePlugin`     | Validate Vite policy imports at transform time      | [vite](../packages/vite/README.md#vite)                        | [Suite](../packages/vite/test/features.test.ts)     | `720f19c` |
| 58  | `route`          | Provide authorized Next.js decision routes          | [next](../packages/next/README.md#nextjs-app-router)           | [Suite](../packages/next/test/features.test.ts)     | `e1f042c` |
| 59  | `decisionSignal` | Derive Angular signals from compiled policies       | [angular](../packages/angular/README.md#angular-signals)       | [Suite](../packages/angular/test/features.test.ts)  | `b003119` |
| 60  | `decisionStore`  | Publish latest policy decisions to Svelte stores    | [svelte](../packages/svelte/README.md#svelte-stores)           | [Suite](../packages/svelte/test/features.test.ts)   | `44c0733` |
| 61  | `activities`     | Register versioned Temporal decision activities     | [temporal](../packages/temporal/README.md#temporal-activities) | [Suite](../packages/temporal/test/features.test.ts) | `bad5511` |
| 62  | `policyTask`     | Register compiled decision tasks with Hatchet       | [hatchet](../packages/hatchet/README.md#hatchet-tasks)         | [Suite](../packages/hatchet/test/features.test.ts)  | `d457074` |

### Phase 31 — Management and operations

| #   | Entry point              | Capability                                               | Guide                                                            | Tests                                                | Commit    |
| --- | ------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------- | --------- |
| 63  | `RuleDashboard`          | Manage policy revisions in a searchable dashboard        | [dashboard](../packages/dashboard/README.md#rule-management)     | [Suite](../packages/dashboard/test/features.test.ts) | `835928d` |
| 64  | `proposePolicy`          | Propose policy revisions through GitHub pull requests    | [versions](../packages/versions/README.md#gitops-proposals)      | [Suite](../packages/versions/test/history.test.ts)   | `06f7808` |
| 65  | `parsePolicy`            | Validate YAML and static TypeScript policies in CI       | [policy](../packages/policy/README.md#policy-as-code)            | [Suite](../packages/policy/test/features.test.ts)    | `5aa79a9` |
| 66  | `remotePolicy`           | Activate verified remote policy revisions                | [versions](../packages/versions/README.md#remote-distribution)   | [Suite](../packages/versions/test/history.test.ts)   | `7c06d40` |
| 67  | `offlinePolicy`          | Restore signed policy snapshots offline                  | [versions](../packages/versions/README.md#offline-first-runtime) | [Suite](../packages/versions/test/history.test.ts)   | `05e5663` |
| 68  | `Marketplace`            | Publish and install local template and operator listings | [versions](../packages/versions/README.md#local-marketplace)     | [Suite](../packages/versions/test/history.test.ts)   | `c219099` |
| 69  | `plugins`                | Compose scoped core builder and visualizer plugins       | [plugins](../packages/plugins/README.md#scoped-plugins)          | [Suite](../packages/plugins/test/features.test.ts)   | `dc1f363` |
| 70  | `ObservabilityDashboard` | Display live policy outcomes latency errors and cost     | [dashboard](../packages/dashboard/README.md#live-observability)  | [Suite](../packages/dashboard/test/features.test.ts) | `66cde22` |

### Verification boundaries

The workspace suites include real Node workers, a Vite build, filesystem restarts, Angular signals, Svelte stores and React DOM interactions. External services use injected clients, mock models and local fixtures. Validate database semantics, client credentials, browser workers, editor activation and workflow delivery against your own infrastructure before deployment. Coverage and JUnit scripts apply to workspaces that declare those scripts.

## End-to-end local check

1. Run `bun run --filter @usex/rule-engine-playground dev` and open the printed address. Run the default example, then change total from 120 to 50. Verify a fallback replaces the initial match. Open the visual editor and apply the draft. Copy a link with synthetic data and verify the restored draft waits for a manual run.
2. Run `node packages/cli/dist/bin.js validate packages/visualizer/src/examples/commerce-policy.json`. Then run `node packages/cli/dist/bin.js run packages/visualizer/src/examples/commerce-policy.json packages/visualizer/src/examples/commerce-order.json` to exercise the packaged CLI.
3. For an integration test without network access, run `bun run --filter @usex/rule-engine-mcp test:unit`. The client and server communicate using an in-memory SDK transport.

## Integration boundaries

- Core is the source of evaluation semantics. Build it before standalone adapters. Configure custom operators, facts and mutations before using the singleton. Keep untrusted users away from registration APIs.
- The AI package needs an application-provided model. The suite uses SDK mocks. Human review is required for business changes. The collaboration adapter needs an application-owned Yjs transport for remote users.
- The local HTTP and MCP servers are independent entry points. Only trusted administrators should operate them. The HTTP example is not a multi-user authorization gateway. Apply the versions package controls in the host.
- The visualizer's graph editor, scenario runner and developer tools are opt-in components or libraries. The playground demonstrates a subset. Shared URLs, saved drafts, traces and diagnostics can contain sensitive data. Use synthetic fixtures.
- Run a regression suite against the actual data domain before accepting conversions, optimizations or generated thresholds. The static analysis, DMN, JSON Logic and counterfactual features intentionally support bounded subsets described in the respective guides.
