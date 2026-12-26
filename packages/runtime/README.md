# @usex/rule-engine-runtime

## RETE matching

`const match = rete({adult: rule, eligible: another})` creates a single-record
network with shared predicate memories and conjunction prefix joins. Sequentially
call await match(input) for matching policy ids and the count of fresh comparisons.
Accepts one flat AND per policy with plain field names, literal finite JSON scalars
and six built-in equality/order operators without messages. Use default operators
and no mutations. Keep one instance per isolated stream. Unsupported trees reject.
