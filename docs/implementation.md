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
| 22     | Developer inspection panel                                                                                          | [devtools](../packages/devtools/README.md)     | [Source](../packages/devtools/test/features.test.ts)          |
| 23A, C | Integer counterfactuals and conservative duplicate removal                                                          | [core](../packages/core/README.md)             | [Source](../packages/core/test/policies.spec.ts)              |
| 23B    | Offline historical reconstruction                                                                                   | [core](../packages/core/README.md)             | [Source](../packages/core/test/facts.spec.ts)                 |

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
