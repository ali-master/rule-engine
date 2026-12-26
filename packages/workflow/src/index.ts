import type { EvaluationResult } from "@usex/rule-engine";
export type Task<T> = () => Promise<T>;
export class Actions<I, O> {
  private handlers = new Map<string, (input: I) => Promise<O>>();
  register(name: string, handler: (input: I) => Promise<O>) {
    if (!name.trim() || this.handlers.has(name))
      throw new Error("Invalid or duplicate action");
    this.handlers.set(name, handler);
    return this;
  }
  async dispatch(decision: EvaluationResult<string>, input: I) {
    if (!decision.isPassed) return;
    const handler = this.handlers.get(decision.value);
    if (!handler) throw new Error("Unknown action");
    return handler(input);
  }
}

export async function pipeline<T>(
  stages: readonly (Task<T> | readonly Task<T>[])[],
) {
  const results: T[][] = [];
  for (const stage of stages)
    results.push(
      typeof stage === "function"
        ? [await stage()]
        : await Promise.all(stage.map((task) => task())),
    );
  return results;
}

function delay(ms: number) {
  if (!Number.isSafeInteger(ms) || ms < 0 || ms > 2147483647)
    throw new RangeError("Invalid delay");
  return ms;
}
const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
export async function retry<T>(
  task: Task<T>,
  attempts: number,
  baseMs: number,
  retryable: (error: unknown) => boolean,
  wait = sleep,
) {
  delay(baseMs);
  if (!Number.isSafeInteger(attempts) || attempts < 1)
    throw new RangeError("Invalid attempts");
  for (let i = 1; ; i++) {
    try {
      return await task();
    } catch (error) {
      if (i >= attempts || !retryable(error)) throw error;
      await wait(Math.min(2147483647, baseMs * 2 ** Math.min(32, i - 1)));
    }
  }
}

export function circuit(threshold: number, cooldown: number, clock = Date.now) {
  delay(cooldown);
  if (!Number.isSafeInteger(threshold) || threshold < 1)
    throw new RangeError("Invalid threshold");
  let failures = 0;
  let until = -Infinity;
  let probe = false;
  let generation = 0;
  return async <T>(task: Task<T>) => {
    if (probe || clock() < until) throw new Error("Circuit open");
    const epoch = generation;
    probe = failures >= threshold;
    try {
      const value = await task();
      if (epoch === generation) {
        failures = 0;
        probe = false;
        until = -Infinity;
      }
      return value;
    } catch (error) {
      if (epoch === generation && ++failures >= threshold) {
        until = clock() + cooldown;
        generation++;
        probe = false;
      }
      throw error;
    }
  };
}

export function idempotent<T>() {
  const entries = new Map<string, Promise<T>>();
  return (key: string, task: Task<T>) => {
    if (!key) throw new Error("Missing operation key");
    const existing = entries.get(key);
    if (existing) return existing;
    const pending = Promise.resolve()
      .then(task)
      .catch((error) => {
        entries.delete(key);
        throw error;
      });
    entries.set(key, pending);
    return pending;
  };
}

export async function compensate(
  steps: readonly { run: Task<void>; undo: Task<void> }[],
) {
  const done: Task<void>[] = [];
  try {
    for (const step of steps) {
      await step.run();
      done.push(() => step.undo());
    }
  } catch (error) {
    const failures = [error];
    for (const undo of done.reverse())
      try {
        await undo();
      } catch (reason) {
        failures.push(reason);
      }
    if (failures.length > 1)
      throw new AggregateError(failures, "Compensation failed");
    throw error;
  }
}

export function approvals(authorize: (actor: string, id: string) => boolean) {
  const pending = new Map<string, (approved: boolean) => void>();
  return {
    request(id: string) {
      if (!id || pending.has(id)) throw new Error("Invalid approval id");
      return new Promise<boolean>((resolve) => pending.set(id, resolve));
    },
    decide(id: string, actor: string, approve: boolean) {
      const resolve = pending.get(id);
      if (!resolve || typeof approve !== "boolean" || !authorize(actor, id))
        throw new Error("Decision denied");
      pending.delete(id);
      resolve(approve);
    },
    pending: () => [...pending.keys()],
  };
}

export interface Journal {
  read: (id: string) => Promise<number | undefined>;
  save: (id: string, next: number) => Promise<void>;
}
export async function resume(
  id: string,
  steps: readonly ((key: string) => Promise<void>)[],
  journal: Journal,
) {
  if (!id) throw new Error("Missing execution id");
  const cursor = (await journal.read(id)) ?? 0;
  if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > steps.length)
    throw new Error("Invalid checkpoint");
  for (let i = cursor; i < steps.length; i++) {
    await steps[i](JSON.stringify([id, i]));
    await journal.save(id, i + 1);
  }
}
export function fileJournal(directory: string): Journal {
  const file = async (id: string) => {
    const { join } = await import("node:path");
    if (!/^[\w-]+$/.test(id)) throw new Error("Invalid execution id");
    return join(directory, `${id}.json`);
  };
  return {
    async read(id) {
      const fs = await import("node:fs/promises");
      try {
        const value = JSON.parse(await fs.readFile(await file(id), "utf8"));
        if (typeof value !== "number") throw new TypeError("Invalid record");
        return value;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
        throw error;
      }
    },
    async save(id, next) {
      const fs = await import("node:fs/promises");
      const name = await file(id);
      await fs.mkdir(directory, { recursive: true });
      await fs.writeFile(`${name}.tmp`, JSON.stringify(next), {
        mode: 0o600,
        flush: true,
      });
      await fs.rename(`${name}.tmp`, name);
    },
  };
}

export function webhook(
  endpoint: string,
  allowed: readonly string[],
  send: typeof fetch = fetch,
) {
  const url = new URL(endpoint);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.hash ||
    !allowed.includes(url.href)
  )
    throw new Error("Unauthorized webhook");
  return async (payload: unknown, id: string) => {
    if (!id) throw new Error("Missing operation key");
    const response = await send(url, {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": id },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error(`Webhook failed ${response.status}`);
    return response.status;
  };
}

export async function schedule<T>(
  when: number | Date,
  task: Task<T>,
  signal?: AbortSignal,
) {
  const due = when instanceof Date ? when.getTime() : Date.now() + when;
  if (!Number.isSafeInteger(due) || (typeof when === "number" && when < 0))
    throw new RangeError("Invalid schedule");
  while (due > Date.now()) {
    signal?.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => {
          signal?.removeEventListener("abort", cancel);
          resolve();
        },
        Math.min(due - Date.now(), 2147483647),
      );
      function cancel() {
        clearTimeout(timer);
        reject(signal?.reason);
      }
      signal?.addEventListener("abort", cancel, { once: true });
    });
  }
  signal?.throwIfAborted();
  return task();
}
