# @usex/rule-engine-workflow

## Action registry

`new Actions<Input, Output>().register("approve", approve)` binds an async
handler to a unique name. Await actions.dispatch(decision, input) using a
string-valued engine decision. Failed decisions skip dispatch. Unknown names
reject. Register only handlers authorized for this policy and validate inputs.

## Pipelines

`await pipeline([load, [email, notify], finish])` executes stages in order.
Arrays run concurrently. Results retain stage and task order. Rejection skips
later stages. Already started siblings may finish. Bound group size in the caller.

## Retries

`await retry(task, 4, 250, isTransient)` permits four total attempts and
waits 250, 500 then 1000 ms, capped at the platform timer limit.
The classifier controls retries. Final errors propagate unchanged.
Use retry-safe actions. Inject an async wait function as argument five for tests.

## Circuit breaker

Keep one `const run = circuit(3, 30000)` per dependency. await run(task)
opens after three consecutive failures. After 30 seconds one probe may run.
Success resets failures and failure restarts cooldown. Older in-flight results
cannot close a newly opened circuit. State is local. Inject a clock for tests.

## Idempotency

`const once = idempotent<number>()` shares one promise and successful result
per operation key. Await once(key, task). Rejected calls release the key.
Include tenant, request and operation identity. Scope the registry to a bounded
batch and discard afterward. Across processes use downstream idempotency keys.

## Compensation

`await compensate([{run: reserve, undo: release}, payment])` executes in
order. A rejection triggers every completed undo in reverse order. The failed
step handles its own partial changes. The original error propagates, or an
AggregateError lists it first followed by undo failures. Use retry-safe undos.

## Human approval

`const gate = approvals(authorize)` creates an in-memory inbox. Await
gate.request(id) before sensitive actions and proceed only on true. List
gate.pending() and call gate.decide(id, authenticatedActor, boolean) from
an authorized endpoint. Denied attempts leave requests pending. Use unique
request ids and persist decisions externally if restarts are possible.

## Durable execution

`await resume("job_42_v1", steps, fileJournal(directory))` reopens a Node
file checkpoint and atomically replaces the cursor after each successful step.
Use a trusted private directory, a single writer per job and an immutable
versioned step list. Stable per-step keys support downstream deduplication
if a crash precedes checkpointing. Delivery is at least once. A custom Journal
can supply durable read and save methods.

## Webhook actions

`const post = webhook(url, configuredUrls, authenticatedFetch)` requires
an exact trusted HTTPS URL without credentials or fragments. await post(body,
key) sends JSON and an idempotency header with a ten-second timeout. Redirects
and non-success statuses reject. Configure destinations outside rule data,
restrict network egress and send only authorized payloads.

## Scheduled actions

`await schedule(5000, task, signal)` delays in ms. A Date specifies an
absolute instant and past dates run immediately. Negative delays reject.
Abort cancels waiting only. Timers are process-local. Persist the target
date as job input and resume with the same date for restartable schedules.
