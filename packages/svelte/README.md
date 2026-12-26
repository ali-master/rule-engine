# @usex/rule-engine-svelte

## Svelte stores

`const decision = decisionStore(rule, inputStore)` creates a readable store.
Read $decision.pending, then check for result or error. The input store must
emit complete objects. Stale completions after updates or unsubscribe are ignored.
Recreate the store for a new policy. The compiled rule is shared by subscribers.
