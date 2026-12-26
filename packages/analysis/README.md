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

## Equivalence

`await equivalent(oldRule, newRule, domains, 1000)` compares pass flags and
serialized JSON values (including key order), ignoring messages. The first
difference includes input, left and right decisions. A positive result covers
only the supplied domain under the solver's assumptions and limits.

## Boolean simplification

`simplify(rule)` returns a new tree. For pure JSON predicates it removes duplicate
terms, flattens associative groups and applies absorption such as A AND (A OR B).
NOR groups retain nesting. Avoid side effects, time-sensitive predicates and
policies depending on failure-message order.

## Missing facts

`await missingFacts(rule, input)` lists distinct absent fields and right-hand
field references in reachable residual branches, in traversal order. Recompute
after supplying answers. Keys are flat, including literal fact provider names.
Opaque predicates may require additional data beyond declared dependencies.

## Decision confidence

`confidence(rule, input, {age:0.8})` returns the fraction of declared fields
present and the mean source quality across all distinct dependencies. Absent or
undefined values contribute zero. Present fields default to one. Supply finite
weights between zero and one. This measures evidence coverage, not probability
of a correct decision.

## Nested output selection

The core can select a child group's result according to traversal order.
Simplification preserves result-bearing nested groups. Partial evaluation
keeps such a route intact while any of its inputs are unknown and consults
the core for its value once all comparisons are resolved.
