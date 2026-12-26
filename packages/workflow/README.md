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
