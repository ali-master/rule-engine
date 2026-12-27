import { vi, it, expect } from "vitest";
import { connect } from "../src/studio/Hub";
it("blocks remote origins before requesting tokens", async () => {
  const token = vi.fn();
  await expect(
    connect(
      { endpoint: "https://other.invalid", name: "B", token },
      new AbortController().signal,
    ),
  ).rejects.toThrow();
  expect(token).not.toHaveBeenCalled();
});
