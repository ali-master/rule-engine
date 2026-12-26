# Phase 13 — @usex/rule-engine-ai

Use on the server with Node 22+ and a Vercel AI SDK 7 LanguageModel supplied by your application. Build core first. Run `bun run test:types`, `bun run test:unit` and `bun run build` here. Tests use SDK mock responses without credentials or network calls.

## A. Draft a rule

```ts
import { draftRule } from "@usex/rule-engine-ai";
const draft = await draftRule(model, "Return true if age is greater than 17");
```

The request can use any language supported by the model. The provider must support JSON output. Empty requests, invalid JSON, validation failures and provider errors reject. Input is sent to your configured provider. Remove sensitive data first. Treat responses as untrusted drafts. Validate allowed fields, operators, complexity and business intent with human review before testing or publishing. Engine validation checks structure and does not guarantee semantic accuracy. No generated rule runs automatically.

## B. Explain a policy

Call `await describeRule(model, rule, "Persian")` for a prose description of the entire policy. English is the default. The model receives the validated rule including literal values. Compare its statements about ordering and thresholds to the source before sharing. Use core explain for a deterministic report about one execution.

## C. Builder assistant

On your authenticated server, call `await assistRule(model, rule, question)`. Return its answer and optional validated draft to the RuleAssistant component. Each request includes the current policy and question. Supply access controls, request limits and provider credentials on the server. No conversation or policy is persisted.

## D. Simplification proposals

Call `await suggestSimplification(model, rule)` for a separate, validated candidate. This is a suggestion, not an equivalence check. Compare messages, payloads and route choices using your scenario suite before applying any changes.

## E. Test generation

Call `const cases = await draftCases(model, rule)`. Use a model with structured output support. Verify the proposed inputs and expected decisions independently, then pass them to `runSuite(rule, cases)` from @usex/rule-engine-testing. Invalid or empty generated cases reject. No cases run during generation.

## F. Conflict analysis

Call `await explainConflicts(model, rule)` for the core findings alongside model commentary. Empty findings skip the provider call. The same limitations as core detectConflicts apply. Use the indices in findings as the source of truth and review any recommended edits manually.

## G. Document extraction

Call `await extractPolicies(model, documentText)` with plain text extracted from a document. Each proposed rule has a literal quote and its first UTF-16 offset. Empty input, unverifiable citations and invalid rules reject. No matches can return an empty array. A matching quotation does not prove correct interpretation. Review exceptions and surrounding clauses. Do not send confidential contracts without approval.

## H. Historical recommendations

Call `await recommendPolicies(model, examples)` with at least two anonymized objects containing input and outcome. Each recommendation includes a validated rule, reason and distinct zero-based supporting indices. The model may return no suggestions. Index checks cannot verify accuracy or fairness. Review evidence, evaluate independent holdout cases and investigate bias before any adoption. No data is retained by this package.

## Decision tree mining

`mine([{input:{x:1},passed:false},{input:{x:2},passed:true}],3)` learns
a greedy tree minimizing weighted Gini impurity. Complete numeric records
and depth 1–10 are required. Passing majority leaves become AND routes.
Ties fall back to failure. Constant or unsplittable data rejects. Use small
samples (quadratic threshold search), hold out validation rows and review
the draft before activation. No model or remote call is involved.

## Anomaly detection

`anomalies(history, observed, 0.01)` flags outcome labels whose empirical
historical frequency is at most 1%, including unseen labels. Each flag
includes index, label and frequency. Supply a representative nonempty baseline
and a threshold in [0,1]. Treat flags as review candidates.

## Rule drift

`drift(previous, recent, 0.1)` compares two nonempty pass-flag windows.
Returns before, after, signed change and a threshold alert in either direction.
0.1 means ten percentage points. Compare the same policy and cohort.
This descriptive statistic does not establish significance or cause.

## Semantic search

`const search = await semanticIndex(docs, async values => (await embedMany({model,values})).embeddings)`
accepts unique id/text documents and an embedding callback such as AI SDK
embedMany. Await search(question, k) for cosine-ranked results. Vectors must
be nonzero, finite and equal in dimension. Rebuild when documents or model
change. Index only text authorized for the current caller and provider.

## Policy RAG

`await askPolicies(model, search, question, 3)` retrieves three documents,
sends them and the question to the model and returns answer and sources.
Missing or unretrieved citations reject. Verify that cited passages actually
support the answer. Filter the corpus by access rights before indexing.

## Migration assistant

`await migrateCode(model, source, examples)` sends authorized source text to
the draft generator without executing it. Supply input and expected passed
for each example. The validated draft and zero-based mismatch indices are
returned for review. Check boundary examples and result values separately.
Never send secrets or activate unreviewed output.

## Impact forecast

`await forecast(current, proposed, historicalInputs)` replays each nonempty
sample against both policies. Returns before and after pass rates, indices
with different pass flags or serialized JSON outputs, and their share.
Use deterministic policies and representative examples. This is a historical
estimate and provides no guarantee about future traffic.

## Natural language analytics

`await analytics(model, "How many failed?", decisions.map(d => d.isPassed))`
asks the model to select total, passed, failed or rate. Only the question is
sent. Counts and the pass fraction are calculated locally. Unsupported
metric names and empty data reject. Pre-filter the cohort in application code.
