# Implementation and verification

The numbered phases below follow the priority list. Later groups collect the remaining proposals. A roadmap entry alone does not indicate availability. Each feature ships locally with its own tests, usage notes and commit.

## Phase 0 — Compatibility baseline

Use Bun from the repository root. Install from the lockfile, build the public core declarations before checking the React packages and run the workspace suites.

```sh
bun install --frozen-lockfile
bun run --filter @usex/rule-engine build
bun run test:types
bun run test:unit
bun run build
bun run test:package
```

For a fast compatibility check run `cd packages/core && bun run test:unit test/compatibility.spec.ts`. The two ordered thresholds 90 and 60 intentionally overlap. A score of 91 selects the first route, 90 selects the second and 60 returns the default with a false pass flag. Single and batch results must agree. Malformed groups must reject before evaluation. New diagnostics must be opt-in and preserve these outcomes.

## Delivery order

1. Execution trace
2. Live execution visualization
3. Rule test suites
4. Conflict detection
5. Decision tables
6. What-if simulation
7. Async operators, then dynamic facts
8. Playground
9. Explanations
10. Compiler
11. NestJS integration
12. MCP server
13. AI integration (text conversion in both directions, assistant, optimization, test generation, conflict analysis, document extraction, recommendations)
14. Persistent versioning and rollback
15. Visual flow editing
16. Engine extensions (priority, decision strategies, chaining, references, scoring, temporal rules, computed fields, three-valued logic, scheduling)
17. Debugging (stepping, breakpoints, replay, heatmaps, coverage map, visual diff, export, dependencies, execution statistics)
18. Authoring (schema, autocomplete, templates, blocks, bulk editing, notes, collaboration, localization, readable preview, complexity advice)
19. Quality (generated cases, boundaries, coverage, regression, impact, shadow mode, lint, datasets, mutation testing)
20. Operations (approval, auditing, roles, tenancy, environments, experiments, rollout, signing, telemetry, redaction)
21. Operators (geography, money, calendars, networks, collections, statistics, strings, versions, structures, Iranian formats)
22. Additional packages (CLI, testing, React, Vue, Zod, JSON Logic, DMN, REST, developer tools)
23. Counterfactual explanations, historical reconstruction and verified optimization
