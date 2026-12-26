# @usex/rule-engine-testing

## Phase 3 — Scenario suites

Use Node 22+ or Bun. Build core first, then run `bun run build` and `bun run test:unit` in this package.

```ts
import { runSuite } from "@usex/rule-engine-testing";
import { Operators } from "@usex/rule-engine";

const report = await runSuite(
  {
    conditions: {
      and: [{ field: "age", operator: Operators.GreaterThan, value: 17 }],
    },
  },
  [
    {
      name: "adult",
      input: { age: 18 },
      expected: { isPassed: true, value: true },
    },
  ],
);
if (!report.passed)
  throw new Error(
    report.results
      .filter((r) => !r.passed)
      .map((r) => r.name)
      .join(", "),
  );
```

Supply one or more named cases with structured-cloneable inputs. Runs are sequential in input order. Each uses a fresh trace on a cloned input. Supply a configured engine as the third argument for custom mutations. Output values use Node deep strict equality. The pass flag is required. Omit message to ignore it. A mismatch retains expected, actual and steps. Thrown errors are captured per case and fail the suite without stopping the remaining cases. Empty suites reject. Avoid logging sensitive payloads or exceptions in CI.

## Phase 19A — Automatic scenarios

Use `await generateCases(rule, seed)` to vary one literal numeric, string or boolean check at a time against the seed. It records current results for regression review. Review expectations independently before accepting them. Dynamic references, object and absent values are skipped. Use simple field names or dotted JSON paths without arrays. Unsafe or incompatible paths throw. The generator executes the policy, so supply safe providers. Run `bun run test:unit` for all phase 19 examples.

## Phase 19B — Boundaries

Use `boundaryInputs(rule, seed, 0.01)` for the values below, at and above each numeric literal or array member. Each record includes path, value and input. Default step is 1. Choose a positive, representable increment for the domain. This helper generates inputs only. Assert outcomes independently.

## Phase 19C — Coverage report

Call `coverage(rule, suite.results)` for rows of pass and fail counts. Divide observed by possible for the fraction of true and false outcomes seen across groups and leaves. The denominator includes unreachable outcomes. Errored cases without steps contribute nothing. Never mix revisions.

## Phase 19D — Regression comparison

Call `await regression(before, after, inputs)` with a nonempty array. It records baseline output, pass status and message, then checks the candidate. A failing baseline rejects. Candidate errors appear as failed cases. Names are zero-based input indices. Freeze external state for reliable comparisons.

## Phase 19E — Impact

Use `await impact(before, after, inputs)` for total sample size, previousMatches, currentMatches, changed cases and errors. Errors are not counted as changes or successful matches. Review individual cases before interpreting changes in counts. Results reflect only your supplied sample.

## Phase 19F — Shadow evaluation

Use `const { live, comparison } = await shadow(primary, candidate, input)`. Return live to the caller. Observe comparison separately for changed and result, or error. Candidate exceptions never replace a primary result. This runs in the same process, with no CPU or external-effect isolation. Use read-only operators and independent resources for shadow traffic.

## Phase 19G — Policy lint

Use `lintRule(rule)` before running cases. Check validation.isValid first. Duplicate sibling comparisons are identified by their JSON paths. Conflict findings use the core pairwise analyzer. Values are compared by serialized form and messages are ignored. Warnings require review, especially for custom operators.

## Phase 19H — Dataset simulator

Call `await simulateDataset(rule, text, "csv")` for header-based CSV or use "json" for an array of input objects. CSV values stay strings, including identifiers with leading zeroes. Use JSON for typed numbers and nested values. Duplicate headers, malformed rows and execution errors reject. The report contains ordered rows, total and matched counts. Data must fit in memory.

## Phase 19I — Mutation testing

Call `await mutationTest(rule, cases)` on a JSON policy and a passing baseline. Each mutant flips one equality or ordering operator to its complement. A failed assertion kills the mutant. A surviving mutant identifies a potential gap. Runtime errors are separate. Unsupported operators are skipped. The source remains unchanged. Each mutant reruns the full suite.

### Browser fixtures

Import `boundaryInputs`, `checks` and `sample` from `@usex/rule-engine-testing/browser` to build input candidates without loading Node utilities or the CSV parser. These helpers never evaluate rules.
