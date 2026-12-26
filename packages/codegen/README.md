# @usex/rule-engine-codegen

## Generate TypeScript

Write `generate(rule)` to a .ts module and import its rule and async evaluate
exports. The generator validates JSON policies and safely quotes the serialized
data. Generated modules require @usex/rule-engine at runtime. Regenerate after
policy changes. Only data is embedded, with no custom operator implementations.
