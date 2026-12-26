# @usex/rule-engine-analysis

## Partial evaluation

`await partial(rule, known)` returns passed or failed with the selected result template,
or pending with remainingConditions and a residualRule. Evaluate it with the union of
known and new inputs. Ordered routes stop at the first certain match. Use immutable
plain scalar fields and the standard deterministic comparison operators without
overrides or mutations. Other predicates stay unresolved. Folding preserves decision
values, while diagnostic messages and evaluation order can change.

## Specialization

`const run = await specialize(rule, {tenant: "north"})` snapshots bindings, partially
evaluates once and compiles any residual. Use `await run(input)` per request.
Conflicting bindings reject. Keep one function per trusted tenant and policy revision.
The same input and message restrictions as partial apply.

## Finite constraint solver

`await solve(rule, {x:[0,1], y:[1]})` enumerates the Cartesian product lazily.
Returns the first passing assignment or null within these domains. Supply
nonempty arrays. The optional third argument caps combinations before execution
(default 10000). Use deterministic policies and explicitly include boundary values.
