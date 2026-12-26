import { parse } from "yaml";
import ts from "typescript";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
function literal(node: ts.Expression): unknown {
  if (
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node)
  )
    return literal(node.expression);
  if (ts.isStringLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  )
    return -Number(node.operand.text);
  if (
    node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword
  )
    return node.kind === ts.SyntaxKind.TrueKeyword;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const keys = new Set<string>();
    return Object.fromEntries(
      node.properties.map((p) => {
        if (
          !ts.isPropertyAssignment(p) ||
          !(ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ||
          keys.has(p.name.text) ||
          p.name.text === "__proto__"
        )
          throw new Error("Invalid property");
        keys.add(p.name.text);
        return [p.name.text, literal(p.initializer)];
      }),
    );
  }
  throw new Error("Only literal policies are supported");
}
export function parsePolicy(file: string, text: string): RuleType {
  let value;
  if (file.endsWith(".json")) value = JSON.parse(text);
  else if (/\.ya?ml$/.test(file)) value = parse(text, { maxAliasCount: 0 });
  else if (file.endsWith(".ts")) {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
    const [statement] = source.statements;
    if (
      source.statements.length !== 1 ||
      !ts.isExportAssignment(statement) ||
      statement.isExportEquals ||
      ts.transpileModule(text, { reportDiagnostics: true }).diagnostics?.length
    )
      throw new Error("Expected one default export");
    value = literal(statement.expression);
  } else throw new Error("Unknown format");
  if (
    !value ||
    typeof value !== "object" ||
    !RuleEngine.validate(value as RuleType).isValid
  )
    throw new Error("Invalid policy");
  return value as RuleType;
}
