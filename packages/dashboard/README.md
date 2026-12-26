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
