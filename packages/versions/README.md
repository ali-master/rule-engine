# Phase 14 — @usex/rule-engine-versions

A Node filesystem store for versioned JSON policies. Build core, then run `bun run build` and `bun run test:unit` here.

```ts
import { RuleVersions } from "@usex/rule-engine-versions";

const store = new RuleVersions("/var/lib/my-app/rules");
const first = await store.save("shipping", rule, 0);
const second = await store.save("shipping", editedRule, first);
const restored = await store.rollback("shipping", first, second);
const snapshot = await store.read("shipping", restored);
const versions = await store.history("shipping");
```

Choose a private application-owned directory on a local filesystem supporting hard links. Supply JSON-only rules and ids of 1–100 ASCII letters, digits, underscores or hyphens. Versions start at 1. History returns ascending numbers or an empty array. Missing snapshots reject. Reads and writes validate against registered operators, so initialize custom operators before opening the store.

Save requires the last version you read (zero for a new id). Competing writes use exclusive hard links to publish a completed file. A version conflict means re-read and resolve changes before retrying. Rollback appends a copy. No prior file is overwritten. Restrict access outside the library, protect the directory from external changes and back it up. Files are plain JSON. This is not a distributed store or a guarantee of persistence through power loss.

## Phase 20A — Approval workflow

After saving a revision, read `await store.stage(id, version)`. Use `await store.advance(id, version, "review", actor)`, followed by approved and published in order. Only the next transition is allowed. Each version starts in draft. Published is a persistent status for that snapshot, not an external deployment. Application code must decide which published version to serve. Correct a rejected submission by saving a new draft.

## Phase 20B — Audit history

Supply the authenticated actor as the fourth argument of save and rollback. Calls without it record "system". Use `await store.audit(id)` for chronological events within each numbered revision. Draft and rollback entries are committed alongside the JSON snapshot, transitions alongside their stage. Legacy bare JSON snapshots remain readable but have no creation event. Filesystem administrators can modify the log. This is not a tamper-proof ledger.

## Phase 20C — Role access

Wrap the store with `authorized(store, authenticatedId, roles)` inside a trusted request handler. Viewer reads snapshots and history, editor saves, rolls back and submits for review, reviewer audits and approves, publisher publishes. Roles are independent. Missing grants throw synchronously. Never pass the underlying store or choose roles from a client payload. Authentication and role assignment belong to your application.

## Phase 20D — Tenant separation

Use `tenantStore(root, tenantId)` with a server-resolved tenant identifier and wrap that instance with authorized. Tenant ids are 1–100 ASCII letters, digits, underscores or hyphens. Separate directories use hex-encoded ids for case-sensitive isolation. This is logical separation under one filesystem account. Verify membership before choosing a tenant.

## Phase 20E — Environments

Use `environmentStore(root, tenantId, "staging")` for separate development, staging or production histories. Promote by reading a reviewed source version and saving it to the destination with its own expected version. This creates a draft and retains the destination approval process. Check permissions in both environments.

## Phase 20F — A/B testing

Use `await experiment("shipping-v1", stableId, control, candidate, input)`. The assignment is deterministic and approximately 50/50 across subjects. Only the assigned rule runs. Aggregate variant and result against your business metric. No identities or outcomes are persisted. Use opaque server-resolved identifiers.

## Phase 20G — Gradual rollout

Use `const active = rollout("release-2", stableId, 15) ? next : current` before evaluation. Keep the release id stable as you increase percentage. Fractional percentages from 0 to 100 are supported. Zero disables the candidate, 100 enables it for all subjects. This selects a version, it does not authorize requests.

## Phase 20H — Signed policy envelopes

Use Node Ed25519 KeyObjects with `const envelope = signRule(rule, context, privateKey)` and `const verified = verifyRule(envelope, context, publicKey)`. Use a context such as tenant/environment/id/version, derived independently on the verifier. Keep the private key in the signing service and obtain the public key from trusted configuration. Preserve the exact payload string. Only evaluate the returned rule. Reject failures. The application must enforce the current version and key rotation. Signing does not encrypt data.

## Phase 20I — OpenTelemetry

Configure an OpenTelemetry provider in your host and call `await observeDecision(rule, input, tracer)` for a single uncached decision. The optional tracer defaults to the API's registered tracer. The rule.evaluate span captures duration, match state and step count without payloads or exception text. Failures set error status, propagate and end the span. Exporting and sampling belong to the host.

## Phase 20J — Trace redaction

Pass genuine core traces through `redactTrace(run)` before sending to diagnostic logs. The returned object retains only the match flag and step kind, structural path, pass flag and duration. It drops fields, operators, actual and expected values, messages and output payloads. Treat decisions and timing as potentially sensitive metadata. Never log the original alongside it.

## GitOps proposals

`await proposePolicy(octokit,{owner,repo,base:"main",id:"access",version:2},rule)`
validates the rule, branches from the selected head, creates an immutable
policies/access/v2.rule.json and opens a draft GitHub PR. Returns its URL.
Use a trusted repository configuration, an authenticated Octokit client and
explicit write authorization. It never merges. Existing paths conflict.
API failures propagate and may leave a branch to inspect before retrying.

## Remote distribution

Publish JSON `{version,envelope:signRule(rule,JSON.stringify([context,version]),privateKey)}`
using immutable positive revisions. Create remotePolicy({endpoint,context,key})
with a trusted HTTPS endpoint, tenant-specific context and pinned public key.
Call refresh() on startup and on updates. Concurrent calls share a request.
evaluate(input) requires a verified active rule. Download, signature or rollback
errors leave the old rule running. An equal revision is a no-op. Use send to
inject authenticated fetch. Bound response size upstream and monitor version().

## Offline-first runtime

`await offlinePolicy(config, directory)` rechecks the last signed release
on disk before any network request. Call refresh() separately. Updates replace
a private checkpoint atomically before switching the active rule. An empty
cache requires an initial refresh. Corrupt signatures reject startup.
Use a trusted directory and a single writer per context. Plan key rotation
and a maximum offline age in the host. Disk deletion resets rollback history.

## Local marketplace

`new Marketplace(privateDirectory, new Map([["extras", registerExtras]]))`
stores immutable JSON listings. publish({id,version,description,templates,
operatorPack}) accepts a template dictionary, a named pack or both.
search(text) matches id and description. install(id,version) invokes an
allowlisted synchronous installer and returns templates. Supply idempotent
installers. Templates must validate against currently available operators,
so install prerequisites first. No remote code is loaded. Control publishing
and installation permissions on the host. Use a dedicated trusted directory.
