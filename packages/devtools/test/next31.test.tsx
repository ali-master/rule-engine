import { it, expect } from "vitest";
import { cpu } from "../src/studio/Sampling";
it("counts only descendants", () =>
  expect(
    cpu(
      JSON.stringify({
        nodes: [
          { id: 1, children: [2], callFrame: { functionName: "cart" } },
          { id: 2, callFrame: { functionName: "equals" } },
        ],
        samples: [2, 3],
        timeDeltas: [2000, 4000],
      }),
      "cart",
    ),
  ).toEqual([{ frame: "equals", ms: 2 }]));
