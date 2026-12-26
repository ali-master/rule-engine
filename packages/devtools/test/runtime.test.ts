import { it, expect } from "vitest";
import { RuleEngine, Operators } from "@usex/rule-engine";
import { createRecorder } from "../src/runtime";
export const rule = {
  conditions: {
    and: [{ field: "x", operator: Operators.Equals, value: 1 }],
    result: { value: "welcome" },
  },
};
it("discovers, versions, bounds and pauses without retaining raw inputs", async () => {
  const recorder = createRecorder({ recording: { maxExecutions: 2 } });
  const { register, getSnapshot, pause, destroy } = recorder;
  try {
    const copy = structuredClone(rule);
    register(copy, { id: "x", name: "Login" });
    expect(getSnapshot().policies).toHaveLength(1);
    await RuleEngine.evaluate(copy, { x: 1, token: "private" });
    copy.conditions.and[0].value = 2;
    await RuleEngine.evaluate(copy, { x: 1 });
    const [a, b] = getSnapshot().runs;
    expect(a.id).toBe(b.id);
    expect(a.revision).not.toBe(b.revision);
    expect(a.trace.result).toEqual({ isPassed: true });
    expect(JSON.stringify(a)).not.toContain("private");
    await RuleEngine.evaluate(rule, [{ x: 2 }, { x: 1 }]);
    expect(getSnapshot().runs.map((r) => r.batch?.index)).toEqual([0, 1]);
    pause();
    await RuleEngine.evaluate(rule, {});
    expect(getSnapshot().runs[1].batch?.index).toBe(1);
  } finally {
    destroy();
  }
  expect(getSnapshot().runs).toEqual([]);
});
it("redacts nested criteria and operator literals, and captures failures", async () => {
  const r = createRecorder({
    recording: { captureInputs: true },
    privacy: { redact: ["profile.email"] },
  });
  try {
    await RuleEngine.evaluate(
      {
        conditions: {
          and: [
            {
              field: "$.profile.email",
              operator: Operators.Equals,
              value: "hidden",
            },
          ],
        },
      },
      { profile: { email: "hidden" }, password: "hidden" },
    );
    expect(JSON.stringify(r.getSnapshot())).not.toContain("hidden");
    await expect(
      RuleEngine.evaluate({ conditions: {} }, {}),
    ).rejects.toBeTruthy();
    expect(r.getSnapshot().runs[1].error).toBeTruthy();
  } finally {
    r.destroy();
  }
});

it("reports the failing operator without retaining its raw error message", async () => {
  const recorder = createRecorder();
  try {
    await expect(
      RuleEngine.evaluate(
        {
          conditions: {
            and: [
              {
                field: "@fact:missing",
                operator: Operators.Equals,
                value: true,
              },
            ],
          },
        },
        {},
      ),
    ).rejects.toBeTruthy();
    const [failed] = recorder.getSnapshot().runs;
    expect(failed.checking?.field).toBe("@fact:missing");
    expect(failed.error).toBe("Error");
  } finally {
    recorder.destroy();
  }
});

it("measures wall time once per batch while counting individual outcomes", async () => {
  const { summary } = await import("../src/Monitor");
  const r = createRecorder();
  try {
    await RuleEngine.evaluate(rule, [{ x: 1 }, { x: 0 }]);
    const [a, b] = r.getSnapshot().runs;
    expect(
      summary([
        { ...a, duration: 1 },
        { ...b, duration: 1 },
        { ...a, batch: undefined, duration: 5 },
      ]),
    ).toMatchObject({
      mean: 3,
      p50: 1,
      p95: 5,
      p99: 5,
      matched: 2,
      fallback: 1,
    });
  } finally {
    r.destroy();
  }
});

it("breaks on the selected path and outcome only", async () => {
  const { stopAt } = await import("../src/Replay");
  const step = {
    path: "$.conditions",
    durationMs: 1,
    isPassed: false,
    kind: "group" as const,
  };
  expect(stopAt(step, step.path, "fail")).toBe(true);
  expect(stopAt(step, step.path, "match")).toBe(false);
  expect(stopAt(step, "elsewhere", "always")).toBe(false);
});

it("profiles leaf costs separately from parent group spans", async () => {
  const { hotspots } = await import("../src/Profiler");
  const r = createRecorder();
  try {
    await RuleEngine.evaluate(rule, { x: 1 });
    const [run] = r.getSnapshot().runs;
    expect(
      hotspots([run]).filter((h) => h.key.startsWith("Operator")),
    ).toMatchObject([{ ms: run.trace.steps[0].durationMs, count: 1 }]);
  } finally {
    r.destroy();
  }
});
it("links compiled snapshots and ignores stale unregister callbacks", async () => {
  const recorder = createRecorder({ discovery: { automatic: false } });
  try {
    const off = recorder.register(rule, { id: "cart", name: "Original" });
    const replacement = structuredClone(rule);
    recorder.register(replacement, { id: "cart", name: "Replacement" });
    off();
    await RuleEngine.getInstance().compile(replacement)({ x: 1 });
    expect(recorder.getSnapshot().runs[0]).toMatchObject({
      name: "Replacement",
      mode: "compiled",
    });
    expect(recorder.getSnapshot().policies).toHaveLength(1);
  } finally {
    recorder.destroy();
  }
});
it("does not execute getters to compute revisions or capture array values", async () => {
  const { sanitize } = await import("../src/runtime");
  const input = [1];
  let reads = 0;
  const get = () => {
    reads++;
    return "secret";
  };
  Object.defineProperty(input, 0, { get });
  const recorder = createRecorder();
  try {
    expect(sanitize(input)).toEqual([undefined]);
    recorder.register(
      Object.defineProperty(structuredClone(rule), "metadata", {
        enumerable: true,
        get,
      }),
      { id: "cart" },
    );
    expect(reads).toBe(0);
  } finally {
    recorder.destroy();
  }
});
