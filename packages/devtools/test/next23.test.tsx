import { it, expect } from "vitest";
import { run } from "./fixture";
import { branch } from "../src/studio/Forks";
it("starts at a chosen frame without writing the recording", async () => {
  expect(
    await branch([run, { ...run, key: "2" }], "2", { total: 110 }),
  ).toMatchObject([{ key: "2", changed: true }]);
  expect(run.input?.total).toBe(85);
});
