# @usex/rule-engine-events

## Complex event patterns

Create `const push = pattern(rule, 5000)` and sequentially await
`push({type:"open", at:123, data:{user:42}})`. A compiled rule sees event,
events, size and counts by type (e.g. $.counts.open) within the inclusive last
5000 ms. Missing counts are absent. Submit ordered finite event times in ms.
State lives in the instance and commits after successful evaluation. Bound
arrival rates externally. Use a separate instance per stream.
