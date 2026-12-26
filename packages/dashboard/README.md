# @usex/rule-engine-dashboard

## Rule management

Render `<RuleDashboard rows={rows} advance={advance} rollback={restore} />`
with authorized {id, version, stage} records from RuleVersions.history and
stage. Include the current head of every policy. The searchable table shows
each revision and its next action. advance(row) requests one stage transition.
rollback(row, expected) restores a historical revision as a new draft.
Callbacks should authorize on the server, check the current head, execute
and refresh rows before resolving. Rejections display an alert. Never expose
filesystem credentials or rely on button visibility for permission checks.

## Live observability

Create one `const source = monitor()` per reporting scope. Wrap evaluation
in `await source.measure("access-v1", () => evaluate(input), 0.001)` and render
`<ObservabilityDashboard source={source} unit="USD" />`. React subscribers
receive a new snapshot on completion. Costs are caller-provided estimates per
attempt, including errors. Mean elapsed milliseconds and pass rate use all
attempts as denominator. Rejections are counted separately and rethrown.
Only per-policy cumulative counters are retained in process. Limit id cardinality
and replace the source to reset. No input values or decision payloads are stored.
