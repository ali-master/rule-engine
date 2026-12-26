import { useState } from "react";
import type { ReactNode } from "react";
import {
  X,
  Type,
  ToggleLeft,
  Search,
  Plus,
  List,
  Layers,
  Hash,
  ChevronDown,
  CalendarDays,
  Braces,
} from "lucide-react";
import { Operators } from "@usex/rule-engine";
import type { Constraint } from "@usex/rule-engine";
import { useLabels } from "../BuilderLocale";
import type {
  RuleBuilderProps,
  OperatorConfig,
  FieldConfig,
} from "../../types";

const comparisonLabels: Record<string, string> = {
  "Greater Than or Equals": "At least (≥)",
  "Less Than or Equals": "At most (≤)",
};
const marks = {
  number: "#",
  string: "T",
  boolean: "✓",
  object: "{}",
  array: "[]",
  date: "D",
};
const icons = {
  number: Hash,
  string: Type,
  boolean: ToggleLeft,
  array: List,
  date: CalendarDays,
  object: Braces,
};
export function FieldIcon({ type = "string" }: { type?: FieldConfig["type"] }) {
  const Icon = icons[type];
  return (
    <span className={`rb-type ${type}`}>
      <Icon />
    </span>
  );
}
export const fieldKey = (name: string) => name.replace(/^\$\./, "");
export function createCheck(
  field?: FieldConfig,
  operators?: OperatorConfig[],
): Constraint {
  const allowed = operators?.filter(
    (o) =>
      !field?.type ||
      !o.applicableTypes?.length ||
      o.applicableTypes.includes(field.type),
  );
  const operator =
    allowed?.find((o) => o.name === Operators.Equals) ?? allowed?.[0];
  const value =
    field?.values?.[0]?.value ??
    (field?.type === "boolean" ? true : field?.type === "number" ? 0 : "");
  return {
    field: field?.name ?? "",
    operator: operator?.name ?? Operators.Equals,
    value:
      operator?.valueType === "none"
        ? undefined
        : operator?.valueType === "multiple"
          ? [value]
          : value,
  };
}
export const fieldTransfer = "application/x-rule-field";
export function Library({
  fields,
  onAdd,
  readOnly,
  templates,
  onClose,
}: {
  onClose: () => void;
  fields: FieldConfig[];
  onAdd: (field: FieldConfig) => void;
  readOnly: boolean;
  templates: () => void;
}) {
  const t = useLabels();
  const [filter, setFilter] = useState("");
  const groups = new Map<string, FieldConfig[]>();
  for (const field of fields) {
    if (
      ![field.label, field.name, field.type, field.group].some((v) =>
        v?.toLowerCase().includes(filter.trim().toLowerCase()),
      )
    )
      continue;
    const key = fieldKey(field.name);
    const name =
      field.group ?? (key.includes(".") ? key.split(".")[0] : "General");
    const list = groups.get(name) ?? [];
    list.push(field);
    groups.set(name, list);
  }
  return (
    <aside className="rb-library" aria-label={t("Field library")}>
      <div className="rb-section">
        <Layers />
        <h2>{t("Fields")}</h2>
        <span className="rb-count">{fields.length}</span>
        <button
          type="button"
          className="rb-tool rb-fields-toggle"
          aria-label={t("Close fields")}
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      <label className="rb-search">
        <Search />
        <input
          autoComplete="off"
          placeholder={t("Search fields…")}
          aria-label={t("Search fields")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        {filter && (
          <button
            type="button"
            aria-label={t("Clear search")}
            onClick={() => setFilter("")}
          >
            <X />
          </button>
        )}
      </label>
      <div className="rb-fields" key={filter ? "filtered" : "all"}>
        {[...groups].map(([group, list]) => (
          <details open key={group}>
            <summary>
              <ChevronDown />
              {group}
              <span>{list.length}</span>
            </summary>
            {list.map((f) => (
              <button
                type="button"
                disabled={readOnly}
                draggable={!readOnly}
                onDragStart={(e) =>
                  e.dataTransfer.setData(fieldTransfer, f.name)
                }
                key={f.name}
                onClick={() => onAdd(f)}
                title={f.description ?? f.name}
              >
                <FieldIcon type={f.type} />
                <span>{f.label ?? fieldKey(f.name)}</span>
                <Plus />
              </button>
            ))}
          </details>
        ))}
        {!groups.size && <p>{t("No fields found")}</p>}
      </div>
      {!readOnly && (
        <button type="button" className="rb-templates" onClick={templates}>
          <Layers />
          {t("Rule templates")}
          <ChevronDown />
        </button>
      )}
    </aside>
  );
}

export function Choice({
  label,
  value,
  children,
  onChange,
  disabled,
  icon,
}: {
  label: string;
  value: string;
  children: ReactNode;
  onChange: (value: string) => void;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  return (
    <div className="rb-choice">
      {icon}
      <select
        className="re-pick"
        autoComplete="off"
        disabled={disabled}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <ChevronDown />
    </div>
  );
}
export function Literal({
  value,
  onChange,
  disabled,
  label,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
  label: string;
}) {
  const [draft, setDraft] = useState<{ text: string; source: unknown }>();
  const invalid = draft && draft.source === value;
  return (
    <input
      autoComplete="off"
      aria-label={label}
      disabled={disabled}
      className="rb-input rb-mono"
      aria-invalid={!!invalid}
      onBlur={() => setDraft(undefined)}
      title={invalid ? "Enter valid JSON" : undefined}
      value={invalid ? draft.text : (JSON.stringify(value) ?? "")}
      onChange={(e) => {
        const text = e.target.value;
        let next;
        try {
          next = JSON.parse(text);
        } catch {
          setDraft({ text, source: value });
          return;
        }
        setDraft(undefined);
        onChange(next);
      }}
    />
  );
}

export function BooleanChoice({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  const t = useLabels();
  return (
    <label className="rb-input rb-boolean">
      <input
        type="checkbox"
        autoComplete="off"
        aria-label={label}
        disabled={disabled}
        checked={value}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path pathLength="1" d="m5 10 3.2 3.2 6.8-7" />
      </svg>
      {t(value ? "True" : "False")}
    </label>
  );
}

export function Values({
  check,
  field,
  operator,
  readOnly,
  custom,
  onChange,
}: {
  check: Constraint;
  field?: FieldConfig;
  operator?: OperatorConfig;
  readOnly: boolean;
  custom: RuleBuilderProps["customValueInputs"];
  onChange: (value: unknown) => void;
}) {
  const t = useLabels();
  const { value } = check;
  const Input = custom?.[check.operator] ?? custom?.[check.field];
  if (operator?.valueType === "none")
    return <span className="rb-muted">{t("No value needed")}</span>;
  if (Input)
    return (
      <Input
        value={value}
        field={check.field}
        onChange={onChange}
        operator={check.operator}
        disabled={readOnly}
      />
    );
  if (
    operator?.valueType === "multiple" ||
    operator?.valueType === "range" ||
    typeof value === "object"
  )
    return (
      <Literal
        label={t("Value")}
        disabled={readOnly}
        value={value}
        onChange={onChange}
      />
    );
  if (typeof value === "boolean" && !field?.values?.length) {
    return (
      <BooleanChoice
        label={t("Value")}
        disabled={readOnly}
        value={value}
        onChange={onChange}
      />
    );
  }
  const choices =
    field?.values ??
    (field?.type === "boolean"
      ? [
          { label: "True", value: true },
          { label: "False", value: false },
        ]
      : undefined);
  if (choices?.length) {
    const index = choices.findIndex((v) => Object.is(v.value, value));
    return (
      <Choice
        label={t("Value")}
        disabled={readOnly}
        value={String(index)}
        onChange={(n) => onChange(choices[Number(n)].value)}
      >
        {index < 0 && (
          <option value="-1" disabled>
            {String(value ?? "Select")}
          </option>
        )}
        {choices.map((v, i) => (
          <option key={i} value={i}>
            {v.label}
          </option>
        ))}
      </Choice>
    );
  }
  const numeric =
    typeof value === "number" ||
    (field?.type === "number" && !String(value).startsWith("$."));
  return (
    <input
      autoComplete="off"
      className="rb-input"
      aria-label={t("Value")}
      disabled={readOnly}
      type={numeric ? "number" : "text"}
      step={numeric ? "any" : undefined}
      placeholder={t("Value")}
      value={String(value ?? "")}
      onChange={(e) =>
        onChange(
          numeric
            ? e.target.value === ""
              ? undefined
              : e.target.valueAsNumber
            : e.target.value,
        )
      }
    />
  );
}

export function Predicate({
  check,
  fields,
  operators,
  readOnly,
  custom,
  onChange,
}: {
  check: Constraint;
  fields: FieldConfig[];
  operators: OperatorConfig[];
  readOnly: boolean;
  custom: RuleBuilderProps["customValueInputs"];
  onChange: (c: Constraint) => void;
}) {
  const t = useLabels();
  const field = fields.find((f) => fieldKey(f.name) === fieldKey(check.field));
  const [manual, setManual] = useState(false);
  const filtered = operators.filter(
    (o) =>
      !field?.type ||
      !o.applicableTypes?.length ||
      o.applicableTypes.includes(field.type) ||
      o.name === check.operator,
  );
  const operator = filtered.find((o) => o.name === check.operator);
  return (
    <div className="rb-predicate">
      {manual || !fields.length ? (
        <div className="rb-manual">
          <input
            autoComplete="off"
            className="rb-input"
            disabled={readOnly}
            aria-label={t("Field")}
            placeholder="$.field"
            value={check.field}
            onChange={(e) => onChange({ ...check, field: e.target.value })}
          />
          {!!fields.length && (
            <button
              type="button"
              onClick={() => setManual(false)}
              aria-label={t("Select from list")}
            >
              <List />
            </button>
          )}
        </div>
      ) : (
        <Choice
          icon={<FieldIcon type={field?.type} />}
          label={t("Field")}
          value={field?.name ?? check.field}
          disabled={readOnly}
          onChange={(name) => {
            if (name === "") {
              setManual(true);
              return;
            }
            const next = fields.find((f) => f.name === name);
            onChange({ ...check, ...createCheck(next, operators) });
          }}
        >
          {!field && check.field && (
            <option value={check.field}>{check.field}</option>
          )}
          {fields.map((f) => (
            <option
              key={f.name}
              value={f.name}
              data-mark={marks[f.type ?? "string"]}
            >
              {f.label ?? fieldKey(f.name)}
            </option>
          ))}
          <option value="" data-mark="+">
            {t("Custom field…")}
          </option>
        </Choice>
      )}
      <Choice
        label={t("Operator")}
        value={check.operator}
        disabled={readOnly}
        onChange={(name) => {
          const next = operators.find((o) => o.name === name);
          if (!next) return;
          const list =
            next.valueType === "multiple" || next.valueType === "range";
          const v = check.value;
          onChange({
            ...check,
            operator: next.name,
            value:
              next.valueType === "none"
                ? undefined
                : list
                  ? Array.isArray(v)
                    ? v
                    : v === undefined
                      ? []
                      : [v]
                  : Array.isArray(v)
                    ? v[0]
                    : v,
          });
        }}
      >
        {!operator && <option value={check.operator}>{check.operator}</option>}
        {filtered.map((o) => (
          <option key={o.name} value={o.name}>
            {t(
              `operator.${o.name}`,
              comparisonLabels[o.label ?? ""] ?? o.label ?? o.name,
            )}
          </option>
        ))}
      </Choice>
      <Values
        check={check}
        field={field}
        operator={operator}
        readOnly={readOnly}
        custom={custom}
        onChange={(value) =>
          onChange({ ...check, value: value as Constraint["value"] })
        }
      />
    </div>
  );
}
