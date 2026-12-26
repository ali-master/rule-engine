import { RuleEngine, Operators } from "@usex/rule-engine";
import {
  TextDocumentSyncKind,
  DiagnosticSeverity,
  createConnection,
} from "vscode-languageserver/node.js";
import type { Diagnostic, Connection } from "vscode-languageserver/node.js";
export function diagnostics(text: string): Diagnostic[] {
  let message = "Invalid policy";
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object") {
      const result = RuleEngine.validate(value);
      if (result.isValid) return [];
      message = result.error?.message ?? message;
    }
  } catch (error) {
    message = String(error);
  }
  return [
    {
      severity: DiagnosticSeverity.Error,
      source: "rule-engine",
      message,
      range: {
        start: { line: 0, character: 0 },
        end: { line: 0, character: 0 },
      },
    },
  ];
}
export function attach(connection: Connection) {
  connection.onInitialize(() => ({
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Full,
      completionProvider: {},
    },
  }));
  const update = (uri: string, text: string) =>
    connection.sendDiagnostics({ uri, diagnostics: diagnostics(text) });
  connection.onDidOpenTextDocument((e) =>
    update(e.textDocument.uri, e.textDocument.text),
  );
  connection.onDidChangeTextDocument((e) =>
    update(e.textDocument.uri, e.contentChanges.at(-1)!.text),
  );
  connection.onDidCloseTextDocument((e) =>
    connection.sendDiagnostics({ uri: e.textDocument.uri, diagnostics: [] }),
  );
  connection.onCompletion(() =>
    Object.values(Operators).map((label) => ({ label })),
  );
  connection.listen();
}
export function start() {
  attach(createConnection());
}
