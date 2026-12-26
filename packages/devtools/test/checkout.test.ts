import { it, expect } from "vitest";
import { quoteOrder } from "../examples/checkout";
import { createRecorder } from "../src/runtime";
it("ties the demo quote to real decisions including zero-cost delivery", async () => {
  const recorder = createRecorder();
  try {
    expect(await quoteOrder({ total: 128, member: true, local: true })).toEqual(
      { shipping: 0, discount: 0.15, protectedParcel: false },
    );
    expect(
      await quoteOrder({ total: 74, member: false, local: false }),
    ).toEqual({ shipping: 12, discount: 0, protectedParcel: true });
    expect(recorder.getSnapshot().runs).toHaveLength(6);
  } finally {
    recorder.destroy();
  }
});
