import { useLabels } from "./BuilderLocale";
import React from "react";
import { CardContent, Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Trash2, AlertCircle } from "lucide-react";
import { FieldSelector } from "./FieldSelector";
import { OperatorSelector } from "./OperatorSelector";
import { ValueInput } from "./ValueInput";
import type { ConstraintEditorProps } from "../types";
import { cn } from "../lib/utils";

export const ConstraintEditor: React.FC<ConstraintEditorProps> = ({
  constraint,
  path,
  fields,
  operators,
  readOnly = false,
  onUpdate,
  onRemove,
}) => {
  const labelFor = useLabels();
  const handleFieldChange = (field: string) => {
    if (onUpdate) {
      onUpdate({ ...constraint, field });
    }
  };

  const handleOperatorChange = (operator: any) => {
    if (onUpdate) {
      onUpdate({ ...constraint, operator });
    }
  };

  const handleValueChange = (value: any) => {
    if (onUpdate) {
      onUpdate({ ...constraint, value });
    }
  };

  const handleTextChange = (key: "message" | "note", text: string) => {
    if (onUpdate) {
      onUpdate({ ...constraint, [key]: text || undefined });
    }
  };

  return (
    <Card
      className={cn(
        "relative rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800",
        readOnly && "opacity-75",
      )}
    >
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start gap-4">
          <div className="flex-1 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor={`${path}-field`}
                  className="text-gray-900 dark:text-gray-100"
                >
                  {labelFor("Field")}
                </Label>
                <FieldSelector
                  value={constraint.field}
                  onChange={handleFieldChange}
                  fields={fields}
                  disabled={readOnly}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={`${path}-operator`}
                  className="text-gray-900 dark:text-gray-100"
                >
                  {labelFor("Operator")}
                </Label>
                <OperatorSelector
                  value={constraint.operator}
                  onChange={handleOperatorChange}
                  operators={operators}
                  fieldType={
                    fields?.find((field) => field.name === constraint.field)
                      ?.type
                  }
                  field={constraint.field}
                  disabled={readOnly}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor={`${path}-value`}
                  className="text-gray-900 dark:text-gray-100"
                >
                  {labelFor("Value")}
                </Label>
                <ValueInput
                  value={constraint.value}
                  onChange={handleValueChange}
                  operator={constraint.operator}
                  field={constraint.field}
                  disabled={readOnly}
                />
              </div>
            </div>

            <label>
              {labelFor("Author note")}
              <Input
                value={constraint.note ?? ""}
                disabled={readOnly}
                onChange={(event) =>
                  handleTextChange("note", event.target.value)
                }
              />
            </label>
            <div className="space-y-2">
              <Label
                htmlFor={`${path}-message`}
                className="flex items-center gap-2 text-gray-900 dark:text-gray-100"
              >
                <AlertCircle className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                {labelFor("Error Message (Optional)")}
              </Label>
              <Input
                id={`${path}-message`}
                value={constraint.message || ""}
                onChange={(e) => handleTextChange("message", e.target.value)}
                placeholder={labelFor("Custom error message")}
                disabled={readOnly}
              />
            </div>
          </div>

          {!readOnly && onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRemove}
              className="shrink-0"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
