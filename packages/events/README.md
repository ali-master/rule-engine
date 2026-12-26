# @usex/rule-engine-events

## Complex event patterns

Create `const push = pattern(rule, 5000)` and sequentially await
`push({type:"open", at:123, data:{user:42}})`. A compiled rule sees event,
events, size and counts by type (e.g. $.counts.open) within the inclusive last
5000 ms. Missing counts are absent. Submit ordered finite event times in ms.
State lives in the instance and commits after successful evaluation. Bound
arrival rates externally. Use a separate instance per stream.

## Stateful rules

`stateful(rule, 0, (n, event, passed) => n + Number(passed))` exposes
async push(event) and snapshot(). Rules see the previous state and event.
Await each push before the next. Use cloneable state and a synchronous reducer.
A thrown reducer leaves state unchanged. Pass a saved snapshot as initial to resume.

## Ordered sequences

Keep a detector from `sequence(["open","close"], 1000)` and call it per event.
It returns a cloned matching contiguous sequence or undefined.
Overlapping matches and exact time boundaries count. Empty patterns reject.

## Sliding window

`const window = slidingWindow(60000)` retains an inclusive rolling minute.
Use window(event.at, event) for arrivals and window(now) on idle ticks.
Each call evicts expired entries and returns a detached array for aggregation.
Time must advance monotonically and match the supplied event.

## Correlation

`const join = correlate(5000, e => e.id ?? "")` groups by a nonempty string.
join(event) returns the current event with all matching earlier events still
in the global window. The selector must be pure and time ordered across keys.

## Absence detection

`const d = absence(5000)` creates a deadline tracker. d.expect(id, at) opens
or replaces a deadline, d.observe(id, at) cancels it through the deadline.
Drive d.tick(now) from your clock to receive overdue keys exactly once.
Tick before reusing a timed-out key.

## Streaming

Use `for await (const row of stream(source, rule, signal))` to consume
event and decision pairs in order. The event is the rule input. The consumer
controls demand. Errors propagate and abort is checked between events.
Pass the same signal to the producer to interrupt blocked reads.

## Deduplication

Use `const accept = deduplicate(30000)` as a predicate before processing.
The first occurrence of a nonempty id wins. Repeats through the inclusive
deadline return false without extending it. Entries expire on later arrivals.
Restarting the instance resets the history.
