# @usex/rule-engine-workflow

## Action registry

`new Actions<Input, Output>().register("approve", approve)` binds an async
handler to a unique name. Await actions.dispatch(decision, input) using a
string-valued engine decision. Failed decisions skip dispatch. Unknown names
reject. Register only handlers authorized for this policy and validate inputs.
