# @usex/rule-engine-vite

## Vite

Register `plugins: [rulePlugin()]` in vite.config.ts and import
`policy from "./access.rule.json?policy"`. The pre-transform validates the
JSON and exports the policy as data. Invalid modules fail the build.
Regular JSON imports are unaffected. Include only client-safe policy data.
