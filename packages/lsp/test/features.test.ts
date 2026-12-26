import { diagnostics, attach } from "../src";
import { vi, it, expect } from "vitest";
import { Operators } from "@usex/rule-engine";
const rule = {
  conditions: { and: [{ field: "x", operator: Operators.Equals, value: 1 }] },
};
it("publishes validation and completion over LSP", () => {
  expect(diagnostics(JSON.stringify(rule))).toEqual([]);
  expect(diagnostics("{")).toHaveLength(1);
  const c = {
    onInitialize: vi.fn(),
    onDidOpenTextDocument: vi.fn(),
    onDidChangeTextDocument: vi.fn(),
    onDidCloseTextDocument: vi.fn(),
    onCompletion: vi.fn(),
    sendDiagnostics: vi.fn(),
    listen: vi.fn(),
  };
  attach(c as unknown as Parameters<typeof attach>[0]);
  c.onDidOpenTextDocument.mock.calls[0][0]({
    textDocument: { uri: "file:///a", text: "{}" },
  });
  expect(c.sendDiagnostics.mock.calls[0][0].diagnostics).toHaveLength(1);
  expect(c.onCompletion.mock.calls[0][0]()).toContainEqual({
    label: Operators.Equals,
  });
});
