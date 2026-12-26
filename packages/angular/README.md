# @usex/rule-engine-angular

## Angular signals

`const result = decisionSignal(rule, signalInput)` creates a lazy computed
signal of decision promises. Use `result() | async` with AsyncPipe to switch
to the latest promise. Update input by reference and recreate the signal when
the rule changes. Invalid rules throw at creation and execution errors reject.
No injection context is needed.
