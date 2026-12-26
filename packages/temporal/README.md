# @usex/rule-engine-temporal

## Temporal activities

Supply `activities: activities({access_v1: rule})` to Worker.create with your
task queue. Use a type-only import of activities in workflow code and
`proxyActivities<ReturnType<typeof activities>>({startToCloseTimeout:"10s"})`.
Call evaluatePolicy({id:"access_v1",input}) on the proxy. Use immutable
policy ids and JSON payloads. Unknown ids and malformed inputs raise a
non-retryable ApplicationFailure. Provider errors use your activity retry policy.
Keep engine execution in the worker outside deterministic workflow code.
