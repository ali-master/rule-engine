import { it, expect } from "vitest";
import { readSession, importSession, exportSession } from "../src/session";
import { createRecorder } from "../src/runtime";
import { RuleEngine, Operators } from "@usex/rule-engine";
it("reapplies recipient privacy, strips sources and assigns fresh keys", async () => {
  const a = createRecorder({
    recording: { captureInputs: true, captureOutputs: true },
  });
  const b = createRecorder();
  try {
    await RuleEngine.evaluate(
      {
        conditions: {
          and: [{ field: "x", operator: Operators.Equals, value: 1 }],
          result: { value: true },
        },
      },
      { x: 1, extra: "sensitive" },
    );
    const data = exportSession(
      a.getSnapshot().runs.map((r) => ({ ...r, source: "personal.ts" })),
    );
    expect(data).not.toContain("personal.ts");
    importSession(b, data);
    const runs = b.getSnapshot().runs;
    expect(runs).toHaveLength(2);
    expect(runs[0].key).not.toBe(runs[1].key);
    expect(JSON.stringify(runs)).not.toContain("sensitive");
    expect(readSession(exportSession(runs))).toHaveLength(2);
    expect(() => importSession(b, '{"version":1,"runs":[{}]}')).toThrow();
    expect(b.getSnapshot().runs).toBe(runs);
  } finally {
    a.destroy();
    b.destroy();
  }
});
it("preserves input validation failures without accepting invalid successful runs", async () => {
  const recorder = createRecorder();
  try {
    await expect(
      RuleEngine.evaluate({ conditions: {} }, {}),
    ).rejects.toBeTruthy();
    const rows = recorder.getSnapshot().runs;
    expect(readSession(exportSession(rows))[0].error).toBeTruthy();
    expect(() =>
      readSession(exportSession([{ ...rows[0], error: undefined }])),
    ).toThrow();
  } finally {
    recorder.destroy();
  }
});
