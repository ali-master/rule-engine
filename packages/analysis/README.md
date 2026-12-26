# @usex/rule-engine-analysis

## Partial evaluation

`await partial(rule, known)` returns passed or failed with the selected result template,
or pending with remainingConditions and a residualRule. Evaluate it with the union of
known and new inputs. Ordered routes stop at the first certain match. Use immutable
plain scalar fields and the standard deterministic comparison operators without
overrides or mutations. Other predicates stay unresolved. Folding preserves decision
values, while diagnostic messages and evaluation order can change.
