import React, { useState } from "react";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, Constraint } from "@usex/rule-engine";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

export type DecisionColumn = Pick<Constraint, "field" | "operator">;

function parse(text: string, label: string) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON in ${label}`);
  }
}

export function tableToRule(
  columns: readonly DecisionColumn[],
  rows: readonly string[][],
  fallback = "",
): RuleType {
  if (!columns.length || !rows.length)
    throw new Error("Provide columns and at least one row");
  const rule: RuleType = {
    conditions: rows.map((row, index) => {
      const label = `row ${index + 1}`;
      if (row.length !== columns.length + 1)
        throw new Error(`Invalid width in ${label}`);
      const and = columns.flatMap((column, i) =>
        row[i].trim()
          ? [{ ...column, value: parse(row[i], `${label}, ${column.field}`) }]
          : [],
      );
      if (!and.length)
        throw new Error(`Add a condition in ${label} or use the default`);
      return {
        and,
        result: { value: parse(row[columns.length], `${label}, result`) },
      };
    }),
    ...(fallback.trim()
      ? { default: { value: parse(fallback, "default") } }
      : {}),
  };
  if (!RuleEngine.validate(rule).isValid)
    throw new Error("Invalid rule. Check fields and operators.");
  return rule;
}

export function DecisionTable({
  columns,
  onApply,
}: {
  columns: readonly DecisionColumn[];
  onApply: (rule: RuleType) => void;
}): React.JSX.Element {
  const blank = () => Array.from({ length: columns.length + 1 }).fill("");
  const [rows, setRows] = useState(() => [blank()]);
  const [fallback, setFallback] = useState("");
  const [error, setError] = useState("");
  function apply() {
    let rule: RuleType;
    try {
      rule = tableToRule(columns, rows, fallback);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setError("");
    onApply(rule);
  }
  return (
    <div className="space-y-3 overflow-x-auto">
      <table>
        <caption>
          First matching row wins. Use JSON values. Leave a condition blank to
          skip it.
        </caption>
        <thead>
          <tr>
            {columns.map(({ field, operator }, i) => (
              <th key={i} scope="col">
                {field} · {operator}
              </th>
            ))}
            <th scope="col">Result</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((value, j) => (
                <td key={j}>
                  <Input
                    className="min-w-32"
                    aria-label={`Row ${i + 1}, ${columns[j]?.field ?? "result"} ${columns[j]?.operator ?? ""}`}
                    value={value}
                    onChange={(event) =>
                      setRows(
                        rows.map((r, k) =>
                          k === i
                            ? r.map((cell, n) =>
                                n === j ? event.target.value : cell,
                              )
                            : r,
                        ),
                      )
                    }
                  />
                </td>
              ))}
              <td>
                <Button
                  type="button"
                  variant="outline"
                  disabled={rows.length === 1}
                  onClick={() => setRows(rows.filter((_, k) => k !== i))}
                >
                  Remove row {i + 1}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <label>
        Default result
        <Input value={fallback} onChange={(e) => setFallback(e.target.value)} />
      </label>
      <Button
        type="button"
        variant="outline"
        onClick={() => setRows([...rows, blank()])}
      >
        Add row
      </Button>
      <Button type="button" onClick={apply}>
        Apply rule
      </Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
