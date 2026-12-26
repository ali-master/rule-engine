import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
export interface EventData {
  type: string;
  at: number;
  id?: string;
  data?: CriteriaObject;
}
function checkTime(at: number, previous = -Infinity) {
  if (!Number.isFinite(at) || at < previous)
    throw new RangeError("Expected ordered finite times");
}
function duration(ms: number) {
  checkTime(ms, 0);
  return ms;
}
const engine = RuleEngine.getInstance();
export function pattern(rule: RuleType, within: number) {
  duration(within);
  const run = engine.compile(rule);
  let history: EventData[] = [];
  return async (event: EventData) => {
    checkTime(event.at, history.at(-1)?.at);
    const events = [
      ...history.filter((e) => event.at - e.at <= within),
      structuredClone(event),
    ];
    const counts = Object.create(null);
    for (const e of events) counts[e.type] = (counts[e.type] ?? 0) + 1;
    const decision = await run({ events, counts, event, size: events.length });
    history = events;
    return decision;
  };
}

export function stateful<S>(
  rule: RuleType,
  initial: S,
  reduce: (state: S, event: EventData, passed: boolean) => S,
) {
  const run = engine.compile(rule);
  let state = structuredClone(initial);
  return {
    snapshot: () => structuredClone(state),
    async push(event: EventData) {
      const copy = structuredClone(state);
      const decision = await run({ state: copy, event });
      state = structuredClone(reduce(copy, event, decision.isPassed));
      return decision;
    },
  };
}

export function sequence(types: readonly string[], within: number) {
  duration(within);
  if (!types.length) throw new RangeError("Empty sequence");
  const pattern = [...types];
  let recent: EventData[] = [];
  return (event: EventData) => {
    checkTime(event.at, recent.at(-1)?.at);
    recent = [...recent, structuredClone(event)].slice(-pattern.length);
    if (
      event.at - recent[0].at <= within &&
      pattern.every((type, i) => type === recent[i]?.type)
    )
      return structuredClone(recent);
  };
}

export function slidingWindow(ms: number) {
  duration(ms);
  let events: EventData[] = [];
  let last = -Infinity;
  return (at: number, event?: EventData) => {
    checkTime(at, last);
    if (event && event.at !== at) throw new RangeError("Mismatched timestamp");
    if (event) events.push(structuredClone(event));
    last = at;
    events = events.filter((e) => at - e.at <= ms);
    return structuredClone(events);
  };
}

export function correlate(ms: number, key: (e: EventData) => string) {
  const window = slidingWindow(ms);
  return (event: EventData) => {
    const id = key(event);
    if (!id) throw new Error("Missing correlation key");
    return window(event.at, event).filter((e) => key(e) === id);
  };
}

export function absence(ms: number) {
  duration(ms);
  let now = -Infinity;
  const deadlines = new Map<string, number>();
  return {
    expect(id: string, at: number) {
      checkTime(at, now);
      checkTime(at + ms);
      now = at;
      deadlines.set(id, at + ms);
    },
    observe(id: string, at: number) {
      checkTime(at, now);
      now = at;
      return at <= (deadlines.get(id) ?? -Infinity) && deadlines.delete(id);
    },
    tick(at: number) {
      checkTime(at, now);
      now = at;
      const missing: string[] = [];
      for (const [id, due] of deadlines)
        if (due < at) {
          missing.push(id);
          deadlines.delete(id);
        }
      return missing;
    },
  };
}

export async function* stream(
  source: AsyncIterable<EventData>,
  rule: RuleType,
  signal?: AbortSignal,
) {
  const run = engine.compile(rule);
  signal?.throwIfAborted();
  for await (const event of source) {
    signal?.throwIfAborted();
    yield { event, decision: await run(event) };
  }
}

export function deduplicate(ms: number) {
  duration(ms);
  const seen = new Map<string, number>();
  let last = -Infinity;
  return ({ id, at }: EventData) => {
    checkTime(at, last);
    if (!id) throw new TypeError("Missing event id");
    last = at;
    for (const [key, time] of seen) {
      if (at - time <= ms) break;
      seen.delete(key);
    }
    if (seen.has(id)) return false;
    seen.set(id, at);
    return true;
  };
}
