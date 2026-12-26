# @usex/rule-engine-runtime

## RETE matching

`const match = rete({adult: rule, eligible: another})` creates a single-record
network with shared predicate memories and conjunction prefix joins. Sequentially
call await match(input) for matching policy ids and the count of fresh comparisons.
Accepts one flat AND per policy with plain field names, literal finite JSON scalars
and six built-in equality/order operators without messages. Use default operators
and no mutations. Keep one instance per isolated stream. Unsupported trees reject.

## Rule index

`ruleIndex(policies)(input)` returns candidate ids by indexing one mandatory
literal equality per eligible conjunction. Complex policies remain candidates.
Use flat inputs and default equality without mutators. Evaluate the candidates
normally to check remaining predicates and apply your own priority order.

## Node worker threads

`await parallel(rule, inputs, 2)` partitions a batch across up to two fresh
Node ESM threads and returns decisions in original order. Use cloneable records
and built-ins. Parent operator registrations and fact providers are isolated.
Worker errors reject the batch. Prefer large batches to amortize startup.

## Browser workers

In a dedicated module worker import serveWorker from
`@usex/rule-engine-runtime/browser` and call serveWorker(self).
From the same subpath use `await workerDecision(new Worker(url,{type:"module"}),rule,input)`.
Each request owns a fresh worker, terminated on completion or error.
Use trusted worker URLs and cloneable built-in rules. Validation failures reject.

## Redis and Valkey

Pass a connected node-redis compatible client to
`distributed(client, "tenant:policy-v3", rule, 60)`. Await the returned function
with a plain JSON input. Keys digest namespace, rule and input. TTL is in seconds.
Use versioned namespaces, trusted cache storage, deterministic predicates and
JSON values only. Responses are stored in plaintext. Invalid hits and client errors
reject. Connection lifecycle, authorization and eviction belong to the application.

## Compiled plans

`const get = compiledCache(100)` caches up to 100 functions by id, revision
and serialized JSON rule. Call get(id, version, rule)(input). Access refreshes
recency and insertion evicts the least recently used plan. Change version when
operator semantics change. Decisions themselves are never stored.

## Adaptive planning

`const run = adaptive(rule)` accepts the RETE subset. Await run(input) to get
a trace. Each call orders checks by observed failures divided by cumulative
milliseconds plus one. Only reached terms train the next plan. Pure independent
terms preserve pass and value. Trace order and first failure can change.

## WebAssembly

`const matches = wasm(rule)` builds synchronous f64 comparison modules.
matches(input) returns a boolean. Supply flat AND rules and finite number
operands only. Invalid reached operands reject. The host needs WebAssembly
compilation enabled. Policy results and messages are outside this predicate API.

## Memory budget

`memoryBound(rule, 65536)(input)` charges serialized UTF-8 bytes for the JSON
rule, input and decision. Oversized inputs reject before execution. Outputs are
checked before return. Temporary allocations, engine heap and external providers
are outside this accounting. Use process isolation for hard memory limits.

## Execution budgets

`await bounded(rule,input,{depth:10,operations:100,ms:500})` preflights every
group and constraint, including short-circuited branches, counting roots at
depth one. Positive integer limits are required. The deadline rejects pending
work and checks trace steps. It cannot interrupt synchronous JavaScript or undo
a provider already in flight. Use cancellable providers for external effects.
