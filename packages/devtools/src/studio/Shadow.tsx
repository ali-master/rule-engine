import { useState, useEffect } from "react";
import type { RuleType } from "@usex/rule-engine";
import type { Recorder, Policy } from "../runtime";
import { compare } from "./Semantic";
import { Candidate } from "./VisualDiff";
import { Code } from "../Explorer";
import type { StudioProps } from "./ui";
export function shadow(
  recorder: Recorder,
  p: Policy,
  next: RuleType,
  report: (row: unknown) => void,
) {
  let last = recorder.getSnapshot().runs.at(-1)?.key;
  let active = true;
  const off = recorder.subscribe(() => {
    const rows = recorder.getSnapshot().runs;
    if (last === rows.at(-1)?.key) return;
    let i = rows.length;
    while (i && rows[i - 1].key !== last) i--;
    last = rows.at(-1)?.key;
    for (const r of rows.slice(i)) {
      const data = r.resolved ?? r.input;
      if (r.id !== p.id || r.revision !== p.revision || !data) continue;
      void compare(p.rule, next, data).then(
        (value) => {
          if (active) report({ key: r.key, ...value });
        },
        (e) => {
          if (active) report(String(e));
        },
      );
    }
  });
  return () => {
    active = false;
    off();
  };
}
export default function Shadow({ policy, recorder }: StudioProps) {
  const [pair, setPair] = useState<{ base: Policy; next: RuleType }>();
  const [reports, setReports] = useState<unknown[]>([]);
  useEffect(() => {
    if (pair)
      return shadow(recorder, pair.base, pair.next, (row) =>
        setReports((old) => [row, ...old].slice(0, 50)),
      );
  }, [pair, recorder]);
  return (
    <>
      {pair ? (
        <button onClick={() => setPair(undefined)}>
          Stop shadow · {pair.base.name}
        </button>
      ) : (
        <Candidate policy={policy}>
          {(base, next) => (
            <button
              onClick={() => {
                setReports([]);
                setPair({ base, next });
              }}
            >
              Start shadow
            </button>
          )}
        </Candidate>
      )}
      <Code title={`Comparisons · ${reports.length}`} value={reports} />
    </>
  );
}
