import { it, expect } from "vitest";
import { hidden } from "../src/studio/Hidden";
import { run } from "./fixture";
it("explains an unmounted control using a binding", () => {
  expect(
    hidden(document, [{ id: "ship", component: "Banner" }], [run])[0],
  ).toMatchObject({ reason: "Not mounted", decision: false });
});
