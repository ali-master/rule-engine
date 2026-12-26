import { it, expect } from "vitest";
import { scan } from "../src/studio/Privacy";
it("distinguishes existing masks from review paths without exposing values", () => {
  const result = scan({
    password: "[Redacted]",
    user: { contact: "person@example.com" },
    token: "secret",
  });
  expect(result).toEqual({
    masked: ["$.password"],
    review: ["$.user.contact", "$.token"],
  });
});
