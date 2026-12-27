import type { StudioProps } from "./ui";
import type { CriteriaObject } from "@usex/rule-engine";
import type { Run } from "../runtime";
import { fixture } from "./Record";
import { canonical } from "./Duplicates";
import { json } from "../model";
import { z } from "zod";
import { Lab } from "./Lab";
import { mocked } from "./Mocks";
export async function branch(
  rows: readonly Run[],
  start: string,
  patch: CriteriaObject,
) {
  const i = rows.findIndex((x) => x.key === start);
  if (i < 0) throw new Error("Starting event expired");
  const steps = [];
  for (const row of rows.slice(i, i + 100)) {
    try {
      const t = fixture(row);
      const { result } = await mocked(
        t.rule,
        json({ ...t.input, ...patch }),
        json(t.facts),
      );
      steps.push({
        id: row.id,
        key: row.key,
        before: t.expected,
        after: result,
        changed:
          t.expected.isPassed !== result.isPassed ||
          ("value" in t.expected &&
            canonical(t.expected.value) !== canonical(result.value)),
      });
    } catch (e) {
      steps.push({ key: row.key, error: String(e) });
    }
  }
  return steps;
}
export default function Forks(ctx: StudioProps) {
  return (
    <Lab
      label="Fork from event"
      initial={{ start: ctx.run?.key ?? "", patch: {} }}
      schema={z.object({
        start: z.string(),
        patch: z.record(z.string(), z.unknown()),
      })}
      execute={(cfg) => branch(ctx.state.runs, cfg.start, cfg.patch)}
    />
  );
}
