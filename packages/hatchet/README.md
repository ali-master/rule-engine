# @usex/rule-engine-hatchet

## Hatchet tasks

`const task = policyTask(hatchet, "eligibility-v1", rule)` registers a
standalone task on a configured Hatchet client. Include task in the worker's
workflows and invoke task.run(input) with JSON criteria. The rule is compiled
at registration and the response has isPassed and value. Use versioned names,
serializable decisions and worker-side authorization. Client configuration,
worker startup and retry settings remain with the host.
