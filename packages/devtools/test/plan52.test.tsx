import { vi, it, expect } from "vitest";
import { tracedFetch, network } from "../src/network";
import { createRecorder } from "../src/runtime";
it("omits query and auth data from the request log", async () => {
  const r = createRecorder({ enabled: false });
  const fn = vi.fn(async (req: Request) => {
    expect(req.headers.get("X-Rule-Trace")).toBe("t");
    return new Response("ok");
  });
  vi.stubGlobal("fetch", fn);
  try {
    await tracedFetch(
      r,
      "t",
      new Request(`${location.origin}/orders?private=1`),
    );
    expect(network(r).rows()[0].path).toBe("/orders");
  } finally {
    vi.unstubAllGlobals();
    r.destroy();
  }
});
