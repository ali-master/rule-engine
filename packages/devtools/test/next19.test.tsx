import { it, expect } from "vitest";
import { rule } from "./fixture";
import { traffic } from "../src/studio/Traffic";
it("schedules exact bursts", async () =>
  expect(
    await traffic(rule, {}, [{ users: 3, rounds: 2, gap: 0 }]),
  ).toMatchObject([{ calls: 6, errors: 0 }]));
