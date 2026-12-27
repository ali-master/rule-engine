import {
  registerDevelopmentOverride,
  observeEvaluations,
} from "@usex/rule-engine";
import type {
  TraceStep,
  RuleType,
  ExecutionTrace,
  EvaluationResult,
  EvaluationEvent,
  CriteriaObject,
} from "@usex/rule-engine";

export interface RecordingOptions {
  correlationId?: (input: EvaluationEvent["input"]) => string | undefined;
  allowOverrides?: boolean;
  captureState?: () => unknown;
  enabled?: boolean;
  environment?: string;
  discovery?: {
    automatic?: boolean;
    includeCompiled?: boolean;
    includeFacts?: boolean;
    includeMutations?: boolean;
    captureSource?: boolean;
  };
  recording?: {
    enabled?: boolean;
    maxExecutions?: number;
    maxAgeMs?: number;
    captureInputs?: boolean;
    captureOutputs?: boolean;
    sampleRate?: number;
  };
  privacy?: { redact?: readonly string[] };
}
export interface Policy {
  id: string;
  name: string;
  group: string;
  revision: string;
  rule: RuleType;
}
export interface Run extends Policy {
  notes?: Record<string, string>;
  overridden?: boolean;
  application?: unknown;
  correlationId?: string;
  key: string;
  at: number;
  mode: EvaluationEvent["mode"];
  instance: number;
  environment: string;
  duration: number;
  mutationMs: number;
  mutationOffset?: number;
  cache: EvaluationEvent["cache"];
  facts: EvaluationEvent["facts"];
  trace: ExecutionTrace;
  input?: CriteriaObject;
  resolved?: CriteriaObject;
  checking?: EvaluationEvent["checking"];
  error?: string;
  source?: string;
  stack?: string;
  batch?: { id: number; index: number; size: number };
}
export interface Registration {
  id: string;
  name?: string;
  group?: string;
  source?: string;
}
type Action =
  | "Override set"
  | "Override reset"
  | "Paused"
  | "Resumed"
  | "Cleared"
  | "Session appended"
  | "Preferences"
  | "Simulation"
  | "Saved revision"
  | "Deleted history"
  | "Note changed";
export interface Snapshot {
  audit?: readonly { action: Action; at: number }[];
  runs: readonly Run[];
  policies: readonly Policy[];
  active: number;
  paused: boolean;
}
const defaults = [
  "password",
  "token",
  "authorization",
  "creditcard",
  "cookie",
  "secret",
  "apikey",
  "access_token",
  "set-cookie",
  "api_key",
  "accesstoken",
  "refreshtoken",
  "refresh_token",
  "credit_card",
  "privatekey",
];
export function sanitize<T>(value: T, redact: readonly string[] = []): T {
  const keys = new Set(
    [...defaults, ...redact].map((k) => k.toLowerCase().replace(/^\$\./, "")),
  );
  const seen = new WeakSet();
  function copy(item: unknown, path: string, depth: number): unknown {
    if (item === null || typeof item !== "object")
      return typeof item === "bigint"
        ? String(item)
        : typeof item === "function" || typeof item === "symbol"
          ? undefined
          : item;
    if (item instanceof Date) return Date.prototype.toJSON.call(item);
    if (depth > 64 || seen.has(item)) return "[Circular]";
    seen.add(item);
    const out = Array.isArray(item)
      ? Array.from({ length: item.length }, (_, i) =>
          copy(
            Object.getOwnPropertyDescriptor(item, i)?.value,
            path,
            depth + 1,
          ),
        )
      : Object.fromEntries(
          Object.keys(item).map((k) => {
            const key = k.toLowerCase();
            const full = path ? `${path}.${key}` : key;
            const field = Object.getOwnPropertyDescriptor(item, "field")?.value;
            const sensitive =
              typeof field === "string" &&
              [field.replace(/^\$\./, ""), field.split(".").pop()!].some((v) =>
                keys.has(v.toLowerCase()),
              );
            const mask =
              keys.has(key) ||
              keys.has(full) ||
              (sensitive && ["value", "actual", "expected"].includes(key));
            return [
              k,
              mask
                ? "[Redacted]"
                : copy(
                    Object.getOwnPropertyDescriptor(item, k)?.value,
                    full,
                    depth + 1,
                  ),
            ];
          }),
        );
    seen.delete(item);
    return out;
  }
  return copy(value, "", 0) as T;
}
export function fingerprint(value: unknown) {
  const text =
    JSON.stringify(value, (_, v) => (typeof v === "bigint" ? String(v) : v)) ??
    "";
  let a = 2166136261;
  let b = 5381;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    b = Math.imul(b, 33) ^ text.charCodeAt(i);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
function resultFor(event: EvaluationEvent, index: number): EvaluationResult {
  const raw = Array.isArray(event.result) ? event.result[index] : event.result;
  if (event.mode === "truth") return { isPassed: raw === true, value: raw };
  if (event.mode === "matches") {
    const all = raw as
      { matches: EvaluationResult[]; fallback: EvaluationResult } | undefined;
    return (
      all?.matches[0] ?? all?.fallback ?? { isPassed: false, value: undefined }
    );
  }
  if (
    event.mode === "trace" ||
    event.mode === "capture" ||
    event.mode === "incremental"
  ) {
    const traced = raw as
      { trace?: ExecutionTrace; result?: EvaluationResult } | undefined;
    return (
      traced?.trace?.result ??
      traced?.result ?? { isPassed: false, value: undefined }
    );
  }
  return (raw as EvaluationResult) ?? { isPassed: false, value: undefined };
}
function describe(
  rule: RuleType,
  meta: Registration | undefined,
  revision: string,
): Policy {
  const root = Array.isArray(rule?.conditions)
    ? rule.conditions[0]
    : rule?.conditions;
  const first = root?.and?.[0] ?? root?.or?.[0] ?? root?.none?.[0];
  const field =
    first &&
    typeof first === "object" &&
    "field" in first &&
    typeof first.field === "string"
      ? first.field.replace(/^\$\./, "")
      : undefined;
  const id = meta?.id ?? revision;
  return {
    id,
    revision,
    rule,
    name:
      meta?.name ?? meta?.id ?? `${field ?? "Rule"} · ${revision.slice(0, 5)}`,
    group: meta?.group ?? field?.split(".")[0] ?? "Discovered",
  };
}
export function createRecorder(config: RecordingOptions = {}) {
  const { discovery: d = {}, recording: r = {} } = config;
  const limit = Math.max(
    1,
    Math.min(50000, Math.floor(r.maxExecutions ?? 1000) || 1),
  );
  const clean = <T>(v: T) => sanitize(v, config.privacy?.redact);
  const listeners = new Set<() => void>();
  const registrations = new Map<string, Policy>();
  const names = new WeakMap<object, Registration>();
  const owners = new Map<string, Registration>();
  const engines = new WeakMap<object, number>();
  let instances = 0;
  let serial = 0;
  const pending = new Map<
    number,
    {
      policy: Policy;
      application?: unknown;
      correlationId?: string;
      inputs?: EvaluationEvent["input"];
      source?: string;
      stack?: string;
    }
  >();
  let snapshot: Snapshot = {
    runs: [],
    policies: [],
    active: 0,
    paused: r.enabled === false,
  };
  let disposed = false;
  function publish(patch: Partial<Snapshot>) {
    snapshot = {
      ...snapshot,
      ...patch,
      active: pending.size,
      policies: [...registrations.values()],
    };
    for (const fn of listeners)
      try {
        fn();
      } catch {
        /* A broken view must not block other subscribers. */
      }
  }
  function audit(action: Action) {
    if (!disposed)
      publish({
        audit: [...(snapshot.audit ?? []), { action, at: Date.now() }].slice(
          -300,
        ),
      });
  }
  function remember(policy: Policy) {
    registrations.set(policy.id, policy);
    if (registrations.size > Math.max(100, limit)) {
      const id = registrations.keys().next().value!;
      registrations.delete(id);
      owners.delete(id);
    }
  }
  function register(rule: RuleType, registration: Registration) {
    if (disposed || config.enabled === false) return () => {};
    if (!registration.id) throw new Error("Registration requires a stable ID");
    const meta = { ...registration };
    const previous = names.get(rule);
    if (previous && owners.get(previous.id) === previous) {
      owners.delete(previous.id);
      registrations.delete(previous.id);
    }
    names.set(rule, meta);
    owners.set(meta.id, meta);
    const masked = clean(rule);
    remember(describe(masked, meta, fingerprint(masked)));
    publish({});
    return () => {
      if (names.get(rule) === meta) names.delete(rule);
      if (owners.get(meta.id) !== meta) return;
      owners.delete(meta.id);
      registrations.delete(meta.id);
      publish({});
    };
  }
  function registration(event: EvaluationEvent, revision: string) {
    const named = names.get(event.rule);
    if (named && owners.get(named.id) === named) return named;
    if (event.mode !== "compiled" && event.mode !== "incremental") return;
    // Compiled plans operate on snapshots, so only infer an unambiguous registration.
    let match: Registration | undefined;
    for (const [id, owner] of owners) {
      if (registrations.get(id)?.revision !== revision) continue;
      if (match) return;
      match = owner;
    }
    return match;
  }
  let age = 0;
  let countLimit = limit;
  let expiry: ReturnType<typeof setTimeout> | undefined;
  function retain(rows: readonly Run[]) {
    clearTimeout(expiry);
    const now = Date.now();
    const keep = (age ? rows.filter((x) => x.at + age > now) : rows).slice(
      -countLimit,
    );
    if (age && keep.length && !disposed) {
      const delay = keep.reduce(
        (n, x) => Math.min(n, x.at + age - now),
        2147483647,
      );
      expiry = setTimeout(
        () => {
          if (!disposed) publish({ runs: retain(snapshot.runs) });
        },
        Math.max(1, delay),
      );
      expiry.unref?.();
    }
    return keep;
  }
  function setRetention(ms: number, count: number) {
    if (
      !Number.isFinite(ms) ||
      ms < 0 ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > limit
    )
      throw new Error("Invalid retention limits");
    age = ms;
    countLimit = count;
    publish({ runs: retain(snapshot.runs) });
    return { age, count };
  }
  if (r.maxAgeMs) setRetention(r.maxAgeMs, limit);
  function commit(runs: Run[]) {
    if (!snapshot.paused && !disposed)
      publish({ runs: retain([...snapshot.runs, ...runs]) });
  }
  function observe(e: Readonly<EvaluationEvent>) {
    if (snapshot.paused || disposed) return;
    if (e.phase === "start") {
      if (e.mode === "compiled" && d.includeCompiled === false) return;
      const masked = clean(e.rule);
      const revision = fingerprint(masked);
      const meta = registration(e, revision);
      if (!meta && d.automatic === false) return;
      if (Math.random() >= (r.sampleRate ?? 1)) return;
      if (!engines.has(e.engine)) engines.set(e.engine, ++instances);
      const policy = describe(masked, meta, revision);
      const stack = d.captureSource
        ? new Error("Evaluation source").stack
            ?.split("\n")
            .slice(1)
            .filter(
              (line) =>
                !/(beginEvaluation|notify|observe |rule-engine\/dist|RuleEngine\.)/.test(
                  line,
                ),
            )
            .join("\n")
        : undefined;
      remember(policy);
      let application: unknown;
      if (r.captureInputs && config.captureState)
        try {
          application = clean(config.captureState());
        } catch {
          application = undefined;
        }
      let correlationId: string | undefined;
      try {
        const id = config.correlationId?.(e.input);
        if (id && /^[\w.:-]{1,128}$/.test(id)) correlationId = id;
      } catch {
        /* optional context */
      }
      pending.set(e.id, {
        correlationId,
        application,
        policy,
        source: meta?.source ?? stack?.split("\n")[0]?.trim(),
        stack,
        inputs: r.captureInputs ? clean(e.input) : undefined,
      });
      publish({});
      return;
    }
    const start = pending.get(e.id);
    if (!start) return;
    pending.delete(e.id);
    const batch = Array.isArray(e.input);
    const count =
      e.phase === "error"
        ? Math.max(1, e.steps.length)
        : batch
          ? e.input.length
          : 1;
    const runs: Run[] = [];
    for (let i = Math.max(0, count - limit); i < count; i++) {
      const failed = e.phase === "error" && i === count - 1;
      const input = Array.isArray(start.inputs)
        ? start.inputs[i]
        : start.inputs;
      const resolved = Array.isArray(e.resolved) ? e.resolved[i] : e.resolved;
      const steps = (e.steps[i] ?? []).map(
        ({ actual, expected, ...step }): TraceStep =>
          r.captureInputs ? clean({ ...step, actual, expected }) : step,
      );
      const result = resultFor(e, i);
      runs.push({
        ...start.policy,
        overridden: e.overridden,
        application: start.application,
        correlationId: start.correlationId,
        key: String(++serial),
        at: e.startedAt,
        mode: e.mode,
        environment: config.environment ?? "local",
        instance: engines.get(e.engine)!,
        source: start.source,
        stack: start.stack,
        batch: Array.isArray(e.input)
          ? { id: e.id, index: i, size: e.input.length }
          : undefined,
        duration: e.durationMs,
        cache: e.cache,
        mutationOffset:
          d.includeMutations === false ? undefined : e.mutationOffset,
        mutationMs: d.includeMutations === false ? 0 : e.mutationMs,
        facts:
          d.includeFacts === false ? [] : e.facts.filter((f) => f.index === i),
        trace: {
          steps,
          result: r.captureOutputs
            ? clean(result)
            : { isPassed: result.isPassed, value: undefined },
        },
        checking: failed ? e.checking : undefined,
        error: failed
          ? e.error instanceof Error
            ? e.error.name
            : "Evaluation failed"
          : undefined,
        input,
        resolved:
          r.captureInputs && d.includeMutations !== false
            ? clean(resolved)
            : undefined,
      });
    }
    commit(runs);
  }
  const overrides = new Map<string, boolean>();
  const stopOverride =
    config.enabled !== false && config.allowOverrides
      ? registerDevelopmentOverride((e) => {
          if (!overrides.size) return;
          const revision = fingerprint(clean(e.rule));
          return overrides.get(registration(e, revision)?.id ?? revision);
        })
      : undefined;
  const off = config.enabled === false ? () => {} : observeEvaluations(observe);
  return {
    audit,
    override(id: string, value?: boolean) {
      if (!stopOverride || disposed)
        throw new Error("Development overrides are disabled");
      if (value === undefined) overrides.delete(id);
      else overrides.set(id, value);
      audit(value === undefined ? "Override reset" : "Override set");
    },
    register,
    annotate(key: string, path: string, text: string) {
      if (disposed) return;
      audit("Note changed");
      publish({
        runs: snapshot.runs.map((r) => {
          if (
            r.key !== key ||
            (path !== "$" && !r.trace.steps.some((s) => s.path === path))
          )
            return r;
          const notes = { ...r.notes };
          if (text.trim())
            Object.defineProperty(notes, path, {
              value: text.trim().slice(0, 2000),
              enumerable: true,
              configurable: true,
            });
          else delete notes[path];
          return { ...r, notes };
        }),
      });
    },
    append(incoming: readonly Run[]) {
      if (disposed || snapshot.paused || config.enabled === false) return;
      const imported = incoming.slice(-limit).map((run) => {
        const { rule, input, resolved, trace, stack, source, ...meta } = run;
        const policy = describe(clean(rule), meta, meta.revision);
        remember(policy);
        return {
          ...meta,
          application: r.captureInputs ? clean(meta.application) : undefined,
          ...policy,
          key: String(++serial),
          input: r.captureInputs ? clean(input) : undefined,
          resolved:
            r.captureInputs && d.includeMutations !== false
              ? clean(resolved)
              : undefined,
          trace: {
            steps: trace.steps.map(({ actual, expected, ...step }) =>
              r.captureInputs ? clean({ ...step, actual, expected }) : step,
            ),
            result: r.captureOutputs
              ? clean(trace.result)
              : { isPassed: trace.result.isPassed, value: undefined },
          },
          facts: d.includeFacts === false ? [] : meta.facts,
          mutationMs: d.includeMutations === false ? 0 : meta.mutationMs,
        };
      });
      if (imported.length) {
        commit(imported);
        audit("Session appended");
      }
    },
    limit,
    setRetention,
    retention: () => ({ age, count: countLimit }),
    getSnapshot: () => snapshot,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    pause(paused = true) {
      if (paused) pending.clear();
      publish({ paused });
      audit(paused ? "Paused" : "Resumed");
    },
    clear() {
      pending.clear();
      publish({ runs: [] });
      audit("Cleared");
    },
    destroy() {
      disposed = true;
      clearTimeout(expiry);
      off();
      stopOverride?.();
      overrides.clear();
      listeners.clear();
      pending.clear();
      registrations.clear();
      owners.clear();
      publish({ runs: [], paused: true, audit: [] });
    },
  };
}
export type Recorder = ReturnType<typeof createRecorder>;
