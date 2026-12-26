import { Actions } from "../src";
import { it, expect } from "vitest";
it("dispatches only registered passing decisions", async () => {
  const actions = new Actions<number, number>().register(
    "double",
    async (n) => n * 2,
  );
  expect(await actions.dispatch({ isPassed: true, value: "double" }, 3)).toBe(
    6,
  );
  expect(
    await actions.dispatch({ isPassed: false, value: "no" }, 3),
  ).toBeUndefined();
  await expect(
    actions.dispatch({ isPassed: true, value: "no" }, 3),
  ).rejects.toThrow();
  expect(() => actions.register("double", async (n) => n)).toThrow();
});
