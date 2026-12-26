# @usex/eslint-plugin-rule-engine

## ESLint flat config

Import the default plugin as policy and add
`{plugins:{policy},rules:{"policy/valid-rule":"error"}}` to your config.
The rule checks the first strict JSON object literal in defineRule({...})
calls with core validation. Variables, computed expressions, comments and
non-JSON object syntax are skipped to avoid executing application code.
