# @usex/rule-engine-plugins

## Scoped plugins

Create `const host = plugins()` and retain the disposer returned by
`host.use({id:"review",builder:p=>({...p,readOnly:true})})`. Pass
host.builder(props) to RuleBuilder and host.visualizer({rule}) to RuleVisualizer
as spread props. Refresh the view after registration changes.
await host.evaluate(rule,input) applies synchronous before hooks to a cloned
input in insertion order, runs the engine then calls after hooks with copies.
Duplicate ids reject. Disposing affects future calls. Errors propagate.
Use trusted code only. UI integrations are type-only imports.
