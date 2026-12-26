import { it, expect } from "vitest";
import { indexedDB } from "fake-indexeddb";
import { historyStore } from "../src/history";
import { run } from "./fixture";
it("evicts old versions and persists no input", async () => {
  const store = (rev: string) =>
    historyStore(
      "save",
      { ...run, revision: rev },
      { maxVersions: 1 },
      indexedDB,
    );
  await store("one");
  const rows = await store("two");
  expect(rows.map((p) => p.revision)).toEqual(["two"]);
  expect(rows[0]).not.toHaveProperty("input");
  expect(await historyStore("clear", undefined, {}, indexedDB)).toEqual([]);
});
