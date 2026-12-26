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
