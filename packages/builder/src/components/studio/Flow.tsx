import { useState, useId } from "react";
import type { LucideIcon } from "lucide-react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  X,
  Trash2,
  Split,
  Settings2,
  Plus,
  MessageSquare,
  Layers,
  GripVertical,
  Ellipsis,
  CornerDownRight,
  Copy,
  ChevronDown,
  Check,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import type {
  RuleType,
  EngineResult,
  Constraint,
  Condition,
} from "@usex/rule-engine";
import type {
  RuleBuilderProps,
  OperatorConfig,
  FieldConfig,
} from "../../types";
import { useLabels } from "../BuilderLocale";
import {
  Predicate,
  Literal,
  fieldTransfer,
  createCheck,
  Choice,
  BooleanChoice,
} from "./fields";

type Item = Condition | Constraint;
type Gate = "and" | "or" | "none";
const orderTransfer = "application/x-rule-row";
export function gateOf(group: Condition): Gate {
  return group.or ? "or" : group.none ? "none" : "and";
}
export function routes(rule: RuleType) {
  return Array.isArray(rule.conditions) ? rule.conditions : [rule.conditions];
}
export function withRoutes(rule: RuleType, next: Condition[]): RuleType {
  return {
    ...rule,
    conditions:
      next.length === 1 && !Array.isArray(rule.conditions) ? next[0] : next,
  };
}
export function append(group: Condition, item: Item) {
  const gate = gateOf(group);
  return { ...group, [gate]: [...(group[gate] ?? []), item] };
}
interface Config {
  fields: FieldConfig[];
  operators: OperatorConfig[];
  custom: RuleBuilderProps["customValueInputs"];
  readOnly: boolean;
  dark: boolean;
  focus?: string;
  clearFocus: () => void;
}
type Command = [string, LucideIcon, () => void, boolean?];
function Actions({
  name,
  items,
  dark,
}: {
  name: string;
  items: Command[];
  dark: boolean;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={name} title={name} className="rb-tool">
        <Ellipsis />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className={`rb-menu${dark ? " rb-night" : ""}`}
          align="end"
          sideOffset={5}
          collisionPadding={8}
        >
          {items.map(([label, Icon, run, disabled]) => (
            <Menu.Item key={label} disabled={disabled} onSelect={run}>
              <Icon />
              {label}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Notes({
  check,
  onChange,
  disabled,
}: {
  check: Constraint;
  onChange: (c: Constraint) => void;
  disabled: boolean;
}) {
  const t = useLabels();
  return (
    <div className="rb-notes">
      {(["note", "message"] as const).map((key) => (
        <label key={key}>
          {t(key === "note" ? "Author note" : "Message")}
          <input
            autoComplete="off"
            className="rb-input"
            value={check[key] ?? ""}
            disabled={disabled}
            onChange={(e) =>
              onChange({ ...check, [key]: e.target.value || undefined })
            }
          />
        </label>
      ))}
    </div>
  );
}
function Group({
  group,
  path,
  config,
  update,
  commands,
  nested = false,
}: {
  group: Condition;
  path: string;
  config: Config;
  update: (next: Condition, action: string) => void;
  commands: Command[];
  nested?: boolean;
}) {
  const t = useLabels();
  const [details, setDetails] = useState<number>();
  const [folded, setFolded] = useState(false);
  const collapsed = folded && !config.focus?.startsWith(`${path}.`);
  const { fields, operators, readOnly, dark } = config;
  const gate = gateOf(group);
  const logicId = useId();
  const children = group[gate] ?? [];
  function save(items: Item[], action: string) {
    update({ ...group, [gate]: items }, action);
  }
  function replace(index: number, item: Item, action = "Edit condition") {
    save(
      children.map((v, i) => (i === index ? item : v)),
      action,
    );
  }
  function move(from: number, to: number) {
    if (
      !Number.isInteger(from) ||
      from === to ||
      to < 0 ||
      from < 0 ||
      from >= children.length ||
      to >= children.length
    )
      return;
    const next = [...children];
    next.splice(to, 0, ...next.splice(from, 1));
    save(next, "Move condition");
    setDetails(undefined);
  }
  function add(field?: FieldConfig) {
    update(append(group, createCheck(field, operators)), "Add condition");
    setFolded(false);
  }
  return (
    <section
      className={`rb-group${nested ? " nested" : ""}${config.focus === path ? " rb-focused" : ""}`}
      data-path={path}
      onDragOver={(e) => {
        if (!readOnly && e.dataTransfer.types.includes(fieldTransfer))
          e.preventDefault();
      }}
      onDrop={(e) => {
        if (readOnly) return;
        const field = fields.find(
          (f) => f.name === e.dataTransfer.getData(fieldTransfer),
        );
        if (field) {
          e.stopPropagation();
          e.preventDefault();
          add(field);
        }
      }}
    >
      <div className="rb-group-head">
        <button
          type="button"
          className="rb-block-label"
          aria-expanded={!collapsed}
          title={t("Toggle group")}
          onClick={() => {
            config.clearFocus();
            setFolded(!collapsed);
          }}
        >
          {nested ? <Layers /> : <Split />}
          {t(nested ? "Group" : "If")}
          <ChevronDown />
        </button>
        <div className="rb-match">
          <b>{t("Match")}</b>
          <div
            className="re-segment rb-logic"
            role="radiogroup"
            aria-label={t("Group operator")}
          >
            {(["and", "or", "none"] as const).map((logic) => (
              <label key={logic}>
                <input
                  type="radio"
                  form=""
                  name={logicId}
                  autoComplete="off"
                  disabled={readOnly}
                  value={logic}
                  checked={gate === logic}
                  onChange={() => {
                    const next = { ...group };
                    delete next[gate];
                    update({ ...next, [logic]: children }, "Change logic");
                  }}
                />
                {t(
                  logic.toUpperCase(),
                  logic === "and" ? "all" : logic === "or" ? "any" : "none",
                )}
              </label>
            ))}
          </div>
          <span>{t("of the following")}</span>
        </div>
        {!readOnly && (
          <Actions
            name={`${t("Group actions")} ${path}`}
            items={commands}
            dark={dark}
          />
        )}
      </div>
      {!collapsed && (
        <>
          <div className="rb-checks">
            {children.map((child, i) => {
              const childPath = `${path}.${gate}[${i}]`;
              const leaf = "field" in child;
              const actions: Command[] = [
                [
                  t("Duplicate"),
                  Copy,
                  () =>
                    save(
                      [
                        ...children.slice(0, i + 1),
                        structuredClone(child),
                        ...children.slice(i + 1),
                      ],
                      "Duplicate condition",
                    ),
                ],
                [t("Move up"), ArrowUp, () => move(i, i - 1), i === 0],
                [
                  t("Move down"),
                  ArrowDown,
                  () => move(i, i + 1),
                  i === children.length - 1,
                ],
                [
                  t("Remove"),
                  Trash2,
                  () => {
                    setDetails(undefined);
                    save(
                      children.filter((_, n) => n !== i),
                      "Remove condition",
                    );
                  },
                ],
              ];
              if (leaf)
                actions.unshift([
                  t("Notes and message"),
                  MessageSquare,
                  () => setDetails(details === i ? undefined : i),
                ]);
              return (
                <div
                  key={childPath}
                  className={`rb-row${config.focus === childPath ? " rb-focused" : ""}`}
                  data-path={childPath}
                  onDragOver={(e) => {
                    if (
                      !readOnly &&
                      e.dataTransfer.types.includes(orderTransfer)
                    )
                      e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (readOnly) return;
                    const [parent, from] = e.dataTransfer
                      .getData(orderTransfer)
                      .split("|");
                    if (parent === path) {
                      e.preventDefault();
                      e.stopPropagation();
                      move(Number(from), i);
                    }
                  }}
                >
                  {!readOnly && (
                    <span
                      className="rb-grip"
                      title={t("Drag to reorder")}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData(orderTransfer, `${path}|${i}`)
                      }
                    >
                      <GripVertical />
                    </span>
                  )}
                  {leaf ? (
                    <>
                      <Predicate
                        check={child}
                        {...config}
                        onChange={(next) => replace(i, next)}
                      />
                      {!readOnly && (
                        <Actions
                          dark={dark}
                          name={`${t("Condition actions")} ${i + 1}`}
                          items={actions}
                        />
                      )}
                      {(details === i ||
                        (readOnly && (child.note || child.message))) && (
                        <Notes
                          check={child}
                          disabled={readOnly}
                          onChange={(next) => replace(i, next)}
                        />
                      )}
                    </>
                  ) : (
                    <Group
                      group={child}
                      path={childPath}
                      nested
                      config={config}
                      commands={actions}
                      update={(next, action) => replace(i, next, action)}
                    />
                  )}
                </div>
              );
            })}
            {!children.length && (
              <p className="rb-muted">
                {t("Add a condition or drop a field here.")}
              </p>
            )}
          </div>
          {!readOnly && (
            <div className="rb-add">
              <button type="button" onClick={() => add(fields[0])}>
                <Plus />
                {t("Add Rule", "Add condition")}
              </button>
              <button
                type="button"
                onClick={() =>
                  update(
                    append(group, { or: [createCheck(fields[0], operators)] }),
                    "Add group",
                  )
                }
              >
                <Layers />
                {t("Add Group", "Add group")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Result({
  passed,
  result,
  onChange,
  readOnly,
  hit,
}: {
  passed: boolean;
  result?: EngineResult;
  onChange: (v?: EngineResult) => void;
  readOnly: boolean;
  hit: boolean;
}) {
  const t = useLabels();
  const [settings, setSettings] = useState(false);
  const value = result ? result.value : passed;
  const kind = typeof value === "object" ? "json" : typeof value;
  const label = t(passed ? "Then" : "Else");
  function setValue(next: unknown) {
    onChange({ ...result, value: next });
  }
  return (
    <div
      className={`rb-result ${passed ? "positive" : "negative"}${hit ? " matched" : ""}`}
    >
      <div className="rb-section">
        <span>{passed ? <Check /> : <X />}</span>
        <strong>{label}</strong>
        {hit && <small>{t("Matched")}</small>}
        <button
          type="button"
          className="rb-tool"
          title={`${label} ${t("settings")}`}
          aria-label={`${label} ${t("settings")}`}
          aria-expanded={settings}
          onClick={() => setSettings(!settings)}
        >
          <Settings2 />
        </button>
      </div>
      <div className="rb-return">
        <CornerDownRight />
        {kind === "json" ? (
          <Literal
            label={label}
            value={value}
            onChange={setValue}
            disabled={readOnly}
          />
        ) : kind === "boolean" ? (
          <BooleanChoice
            label={label}
            value={Boolean(value)}
            onChange={setValue}
            disabled={readOnly}
          />
        ) : (
          <input
            autoComplete="off"
            className="rb-input"
            aria-label={label}
            type={kind === "number" ? "number" : "text"}
            step={kind === "number" ? "any" : undefined}
            value={value ?? ""}
            onChange={(e) =>
              setValue(
                kind === "number" ? Number(e.target.value) : e.target.value,
              )
            }
            disabled={readOnly}
          />
        )}
      </div>
      {settings && (
        <div className="rb-outcome-settings">
          <Choice
            label={`${label} ${t("type")}`}
            value={kind}
            disabled={readOnly}
            onChange={(v) =>
              setValue(
                v === "number"
                  ? 0
                  : v === "boolean"
                    ? passed
                    : v === "json"
                      ? {}
                      : String(value ?? ""),
              )
            }
          >
            {["string", "boolean", "number", "json"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Choice>
          <label>
            {t("Message")}
            <input
              autoComplete="off"
              className="rb-input"
              value={result?.message ?? ""}
              disabled={readOnly}
              onChange={(e) =>
                onChange({
                  ...result,
                  value,
                  message: e.target.value || undefined,
                })
              }
            />
          </label>
          {!readOnly && (
            <button type="button" onClick={() => onChange()}>
              {t("Use implicit result")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
export function Flow({
  rule,
  config,
  commit,
  match,
}: {
  rule: RuleType;
  config: Config;
  commit: (rule: RuleType, action: string) => void;
  match?: number;
}) {
  const t = useLabels();
  const groups = routes(rule);
  const { readOnly } = config;
  function save(items: Condition[], action: string) {
    commit(withRoutes(rule, items), action);
  }
  function update(i: number, next: Condition, action: string) {
    save(
      groups.map((g, n) => (i === n ? next : g)),
      action,
    );
  }
  function insert(
    i: number,
    group: Condition = {
      and: [createCheck(config.fields[0], config.operators)],
    },
  ) {
    save([...groups.slice(0, i), group, ...groups.slice(i)], "Add route");
  }
  return (
    <div className="rb-flow">
      {groups.map((group, i) => {
        const path = Array.isArray(rule.conditions)
          ? `$.conditions[${i}]`
          : "$.conditions";
        const last = i === groups.length - 1;
        return (
          <div className="rb-route" key={path}>
            {groups.length > 1 && (
              <div className="rb-route-number">
                {t("Route")} {i + 1}
              </div>
            )}
            <Group
              group={group}
              path={path}
              config={config}
              update={(g, action) => update(i, g, action)}
              commands={[
                [t("Add route"), Plus, () => insert(i + 1)],
                [
                  t("Duplicate route"),
                  Copy,
                  () => insert(i + 1, structuredClone(group)),
                ],
                [
                  t("Move up"),
                  ArrowUp,
                  () => {
                    const next = [...groups];
                    next.splice(i - 1, 0, ...next.splice(i, 1));
                    save(next, "Reorder routes");
                  },
                  i === 0,
                ],
                [
                  t("Move down"),
                  ArrowDown,
                  () => {
                    const next = [...groups];
                    next.splice(i + 1, 0, ...next.splice(i, 1));
                    save(next, "Reorder routes");
                  },
                  last,
                ],
                [
                  t("Remove route"),
                  Trash2,
                  () =>
                    save(
                      groups.filter((_, n) => n !== i),
                      "Remove route",
                    ),
                  groups.length === 1,
                ],
              ]}
            />
            <div className="rb-fork" aria-hidden="true">
              <i />
              <i />
            </div>
            <div className="rb-results">
              <Result
                passed
                result={group.result}
                readOnly={readOnly}
                hit={match === i}
                onChange={(result) =>
                  update(i, { ...group, result }, "Change result")
                }
              />
              {last ? (
                <Result
                  passed={false}
                  readOnly={readOnly}
                  result={rule.default}
                  hit={match === -1}
                  onChange={(result) =>
                    commit({ ...rule, default: result }, "Change fallback")
                  }
                />
              ) : (
                <div className="rb-next">
                  <CornerDownRight />
                  {t("Else try route")} {i + 2}
                </div>
              )}
            </div>
          </div>
        );
      })}
      {!groups.length && !readOnly && (
        <button type="button" className="rb-primary" onClick={() => insert(0)}>
          <Plus />
          {t("Add Condition Group")}
        </button>
      )}
    </div>
  );
}
