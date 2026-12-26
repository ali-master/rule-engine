import { it, expect } from "vitest";
import { editorLink } from "../src/studio/Editor";
it("escapes file paths and confines links to the configured project", () => {
  expect(editorLink("vscode", "/my repo", "/src/cart.ts:4:2")).toBe(
    "vscode://file/my%20repo/src/cart.ts:4:2",
  );
  expect(editorLink("webstorm", "/repo", "file.ts")).toContain("line=1");
  for (const path of ["../out", "https://host", "/a/../../out"])
    expect(editorLink("cursor", "/repo", path)).toBeUndefined();
});
