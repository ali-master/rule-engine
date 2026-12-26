# @usex/rule-engine-policy

## Policy as code

Place *.rule.json, *.rule.yaml, *.rule.yml or *.rule.ts files under policies/.
Run `bun packages/policy/src/check.ts` from the repository root after building
core. CI validates every matching file and exits nonzero on errors. Use a single
default object export with literal fields in TypeScript. as const and satisfies
are unwrapped syntactically. Imports, variables, calls, spreads and YAML aliases
are unsupported. The checker never imports submitted code. parsePolicy(file,text)
returns the same validated RuleType programmatically.
