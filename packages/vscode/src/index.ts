import { createRequire } from "node:module";
import type * as VSCode from "vscode";
import { RuleEngine } from "@usex/rule-engine";
export function diagnose(text: string) {
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object") return "Expected rule object";
    const check = RuleEngine.validate(value);
    return check.isValid
      ? undefined
      : (check.error?.message ?? "Invalid policy");
  } catch (error) {
    return String(error);
  }
}
export function activate(context: VSCode.ExtensionContext) {
  const vscode: typeof VSCode = createRequire(__filename)("vscode");
  const diagnostics =
    vscode.languages.createDiagnosticCollection("rule-engine");
  function check(document: VSCode.TextDocument) {
    if (!document.fileName.endsWith(".rule.json")) return;
    const error = diagnose(document.getText());
    diagnostics.set(
      document.uri,
      error
        ? [
            new vscode.Diagnostic(
              document.lineAt(0).range,
              error,
              vscode.DiagnosticSeverity.Error,
            ),
          ]
        : [],
    );
  }
  context.subscriptions.push(
    diagnostics,
    vscode.workspace.onDidOpenTextDocument(check),
    vscode.workspace.onDidChangeTextDocument((e) => check(e.document)),
    vscode.workspace.onDidCloseTextDocument((d) => diagnostics.delete(d.uri)),
  );
  vscode.workspace.textDocuments.forEach(check);
}
