import { it, expect } from "vitest";
import { mapped } from "../src/studio/Mapping";
it("maps Vite locations using source maps and preserves unmapped frames", () => {
  const stack = "at call (http://localhost/app.js?t=1:1:1)\n@/other.js:1:3";
  const frames = mapped(stack, {
    "/app.js": {
      version: 3,
      sources: ["cart.ts"],
      names: [],
      mappings: "AAAA",
    },
  });
  expect(frames.map((f) => f.original)).toEqual(["cart.ts:1:1", ""]);
  expect(mapped(stack, { "/app.js": "bad" })[0].original).toBe("");
});
