import { it, expect } from "vitest";
import { threads } from "../src/studio/Threads";
it("keeps replies on resolution", () => {
  const data = {
    kind: "comment" as const,
    text: "@Ali",
    thread: "1",
    target: "p",
    resolved: false,
  };
  expect(
    threads(
      [
        { seq: 1, by: "b", data },
        { seq: 2, by: "a", data: { ...data, resolved: true, text: "" } },
      ],
      "p",
    ).get("1"),
  ).toEqual({ resolved: true, messages: ["b · @Ali"] });
});
