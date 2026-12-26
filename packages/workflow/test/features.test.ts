import { pipeline, Actions } from "../src";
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
it("runs parallel groups between serial barriers and stops on failure", async () => {
  const log: number[] = [];
  const action = (n: number) => async () => {
    log.push(n);
    return n;
  };
  expect(
    await pipeline([action(1), [action(2), action(3)], action(4)]),
  ).toEqual([[1], [2, 3], [4]]);
  await expect(
    pipeline([
      async () => {
        throw new Error("stop");
      },
      action(5),
    ]),
  ).rejects.toThrow();
  expect(log).toEqual([1, 2, 3, 4]);
});
