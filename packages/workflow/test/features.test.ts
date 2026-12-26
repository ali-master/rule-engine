import {
  webhook,
  schedule,
  retry,
  resume,
  pipeline,
  idempotent,
  fileJournal,
  compensate,
  circuit,
  approvals,
  Actions,
} from "../src";
import { vi, it, expect } from "vitest";

import { rm, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

it("dispatches only registered passing decisions", async () => {
  const actions = new Actions<number, number>().register(
    "double",
    async (n) => n * 2,
  );
  expect(await actions.dispatch({ isPassed: true, value: "double" }, 3)).toBe(
    6,
  );
  expect(
    await actions.dispatch({ isPassed: false, value: "no" }, 3),
  ).toBeUndefined();
  await expect(
    actions.dispatch({ isPassed: true, value: "no" }, 3),
  ).rejects.toThrow();
  expect(() => actions.register("double", async (n) => n)).toThrow();
});
it("runs parallel groups between serial barriers and stops on failure", async () => {
  const log: number[] = [];
  const action = (n: number) => async () => {
    log.push(n);
    return n;
  };
  expect(
    await pipeline([action(1), [action(2), action(3)], action(4)]),
  ).toEqual([[1], [2, 3], [4]]);
  await expect(
    pipeline([
      async () => {
        throw new Error("stop");
      },
      action(5),
    ]),
  ).rejects.toThrow();
  expect(log).toEqual([1, 2, 3, 4]);
});
it("backs off exponentially and stops on permanent failure", async () => {
  const pauses: number[] = [];
  let n = 0;
  expect(
    await retry(
      async () => {
        if (++n < 3) throw new Error("busy");
        return n;
      },
      3,
      10,
      () => true,
      async (ms) => {
        pauses.push(ms);
      },
    ),
  ).toBe(3);
  expect(pauses).toEqual([10, 20]);
  await expect(
    retry(
      async () => {
        throw new Error("fatal");
      },
      3,
      10,
      () => false,
    ),
  ).rejects.toThrow("fatal");
});
it("blocks after threshold and allows one recovery probe", async () => {
  let now = 0;
  const run = circuit(1, 10, () => now);
  await expect(
    run(async () => {
      throw new Error("down");
    }),
  ).rejects.toThrow("down");
  await expect(run(async () => 1)).rejects.toThrow("open");
  now = 10;
  const probe = run(async () => 2);
  await expect(run(async () => 1)).rejects.toThrow("open");
  expect(await probe).toBe(2);
  expect(await run(async () => 3)).toBe(3);
});
it("coalesces concurrent calls and evicts rejected attempts", async () => {
  const run = idempotent<number>();
  let calls = 0;
  const task = async () => ++calls;
  expect(await Promise.all([run("x", task), run("x", task)])).toEqual([1, 1]);
  await expect(
    run("y", async () => {
      throw new Error("retry");
    }),
  ).rejects.toThrow();
  expect(await run("y", task)).toBe(2);
});
it("unwinds completed steps and collects undo failures", async () => {
  const log: number[] = [];
  const steps = [1, 2, 3].map((n) => ({
    async run() {
      if (n === 3) throw new Error("stop");
    },
    async undo() {
      log.push(n);
      if (n === 2) throw new Error("undo");
    },
  }));
  await expect(compensate(steps)).rejects.toMatchObject({
    errors: [new Error("stop"), new Error("undo")],
  });
  expect(log).toEqual([2, 1]);
});
it("requires authorization and consumes each decision once", async () => {
  const gate = approvals((actor) => actor === "owner");
  const result = gate.request("1");
  expect(() => gate.decide("1", "other", true)).toThrow();
  expect(gate.pending()).toEqual(["1"]);
  gate.decide("1", "owner", false);
  expect(await result).toBe(false);
  expect(() => gate.decide("1", "owner", true)).toThrow();
});
it("reopens a disk journal and skips completed actions", async () => {
  const dir = await mkdtemp(join(tmpdir(), "workflow-"));
  try {
    let count = 0;
    const step = async () => {
      count++;
    };
    await expect(
      resume(
        "v1",
        [
          step,
          async () => {
            throw new Error("stop");
          },
        ],
        fileJournal(dir),
      ),
    ).rejects.toThrow();
    await resume("v1", [step, step], fileJournal(dir));
    expect(count).toBe(2);
    await expect(resume("../bad", [], fileJournal(dir))).rejects.toThrow();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
it("posts only to approved destinations without redirects", async () => {
  const url = "https://example.test/events";
  expect(() => webhook(url, [])).toThrow();
  const send = webhook(url, [url], async (_, init) => {
    expect(init?.redirect).toBe("error");
    expect(init?.body).toBe("{}");
    return new Response(null, { status: 204 });
  });
  expect(await send({}, "id")).toBe(204);
  await expect(
    webhook(
      url,
      [url],
      async () => new Response(null, { status: 500 }),
    )({}, "id"),
  ).rejects.toThrow("500");
});
it("waits for deadlines and supports cancellation", async () => {
  vi.useFakeTimers();
  try {
    const controller = new AbortController();
    const job = schedule(5, async () => 1, controller.signal);
    controller.abort();
    await expect(job).rejects.toThrow();
    const future = schedule(new Date(Date.now() + 10), async () => 2);
    await vi.advanceTimersByTimeAsync(10);
    expect(await future).toBe(2);
    await expect(schedule(-1, async () => 3)).rejects.toThrow();
  } finally {
    vi.useRealTimers();
  }
});
