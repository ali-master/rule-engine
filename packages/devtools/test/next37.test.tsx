import { it, expect } from "vitest";
import { rule } from "./fixture";
import { permissions } from "../src/studio/Permissions";
it("flags a mismatch", async () =>
  expect(
    await permissions(rule, [
      { role: "staff", resource: "order", action: "read", allow: true },
    ]),
  ).toMatchObject([{ passed: false }]));
