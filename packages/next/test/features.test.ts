import { route } from "../src";
import { it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("authorizes app router requests and validates JSON", async () => {
  const request = (body: string) =>
    new Request("https://example.test/api", { method: "POST", body });
  const post = route(
    rule,
    async () => true,
    (v) => v as Record<string, number>,
  );
  expect(await (await post(request('{"x":1}'))).json()).toEqual({
    isPassed: true,
    value: true,
  });
  expect((await post(request("null"))).status).toBe(400);
  expect(
    (
      await route(
        rule,
        async () => false,
        () => ({}),
      )(request("{}"))
    ).status,
  ).toBe(403);
});
