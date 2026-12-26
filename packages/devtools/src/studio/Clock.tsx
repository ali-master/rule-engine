import { useState } from "react";
import { checks } from "@usex/rule-engine-testing/browser";
import { Operators as O } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import { simulate } from "../Playground";
import { json } from "../model";
import { Job } from "./ui";
import type { StudioProps } from "./ui";
export function freeze(rule: RuleType, instant: string) {
  const now = new Date(instant).toISOString();
  const draft = structuredClone(rule);
  const pairs = new Map([
    [O.DateAfterNow, O.DateAfter],
    [O.DateBeforeNow, O.DateBefore],
    [O.DateAfterNowOrEquals, O.DateAfterOrEquals],
    [O.DateBeforeNowOrEquals, O.DateBeforeOrEquals],
    [O.DateEqualsToNow, O.DateEquals],
    [O.DateNotEqualsToNow, O.DateNotEquals],
  ]);
  for (const { check } of checks(draft).leaves) {
    const op = pairs.get(check.operator as O);
    if (op) Object.assign(check, { operator: op, value: now });
  }
  return { now, draft };
}
export default function Clock({ policy, run }: StudioProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [zone, setZone] = useState("+00:00");
  return policy ? (
    <>
      <div className="tools">
        <input
          type="datetime-local"
          aria-label="Virtual time"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          aria-label="UTC offset"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
        />
      </div>
      <Job
        label="Evaluate at this instant"
        run={async () => {
          const { now, draft } = freeze(policy.rule, date + zone);
          return {
            now,
            trace: await simulate(
              json(draft),
              json({ ...run?.input, clock: { now } }),
            ),
          };
        }}
      />
    </>
  ) : (
    <p>Select a rule</p>
  );
}
