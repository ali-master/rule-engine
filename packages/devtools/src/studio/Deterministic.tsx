import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { fixture } from "./Record";
import { canonical } from "./Duplicates";
import { json } from "../model";
import { Job } from "./ui";
import { freeze } from "./Clock";
import { mocked } from "./Mocks";
export async function deterministic(r: Run) {
  const c = fixture(r);
  if (json(c).includes("[Redacted]")) throw new Error("Masked fixture");
  const { now, draft } = freeze(c.rule, new Date(r.at).toISOString());
  const replay = await mocked(draft, json(c.input), json(c.facts));
  return {
    now,
    expected: c.expected,
    replayed: replay.result,
    matched: Object.entries(c.expected).every(
      ([k, v]) => canonical(v) === canonical(Reflect.get(replay.result, k)),
    ),
  };
}
export default function Deterministic({ run }: StudioProps) {
  return run ? (
    <Job label="Replay captured dependencies" run={() => deterministic(run)} />
  ) : (
    <p>Select a decision</p>
  );
}
