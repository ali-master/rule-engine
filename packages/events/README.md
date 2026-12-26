# @usex/rule-engine-events

## Complex event patterns

Create `const push = pattern(rule, 5000)` and sequentially await
`push({type:"open", at:123, data:{user:42}})`. A compiled rule sees event,
events, size and counts by type (e.g. $.counts.open) within the inclusive last
5000 ms. Missing counts are absent. Submit ordered finite event times in ms.
State lives in the instance and commits after successful evaluation. Bound
arrival rates externally. Use a separate instance per stream.

## Stateful rules

`stateful(rule, 0, (n, event, passed) => n + Number(passed))` exposes
async push(event) and snapshot(). Rules see the previous state and event.
Await each push before the next. Use cloneable state and a synchronous reducer.
A thrown reducer leaves state unchanged. Pass a saved snapshot as initial to resume.

## Ordered sequences

Keep a detector from `sequence(["open","close"], 1000)` and call it per event.
It returns a cloned matching contiguous sequence or undefined.
Overlapping matches and exact time boundaries count. Empty patterns reject.
