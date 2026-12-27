import type { StudioProps } from "./ui";
import { fingerprint } from "../runtime";
import { Code } from "../Explorer";
import { changes } from "../Playground";
import { useSyncExternalStore, useState } from "react";
import { Job } from "./ui";
import { room, exchange } from "../team";
import { Candidate } from "./VisualDiff";
import { suites } from "./Record";
import { execute } from "./Runner";
export function canApprove(results: boolean[]) {
  return results.length > 0 && results.every(Boolean);
}
export default function Approvals({
  policy,
  options,
  recorder,
  notify,
}: StudioProps) {
  const [test, setTest] = useState<{ key: string; results: boolean[] }>();
  const feed = room(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read);
  return (
    <Candidate policy={policy}>
      {(p, draft) => {
        const key = fingerprint([p.id, p.revision, draft]);
        const event = events
          .slice()
          .reverse()
          .find((x) => x.data.kind === "review" && x.data.key === key);
        const results = test?.key === key ? test.results : [];
        return (
          <div key={key}>
            <h3>
              {event?.data.kind === "review"
                ? `${event.data.status} · ${event.by}`
                : "Pending"}
            </h3>
            <Code title="Changes" value={changes(p.rule, draft)} />
            <Job
              label="Check saved tests"
              run={async () => {
                const rows = await Promise.all(
                  (suites.get(recorder) ?? [])
                    .filter((t) => t.id === p.id && t.revision === p.revision)
                    .map((t) => execute(t, draft)),
                );
                setTest({ key, results: rows.map((r) => r.passed) });
                return rows;
              }}
            />
            <div className="tools">
              {(["Pending", "Approved", "Changes requested"] as const).map(
                (status) => (
                  <button
                    key={status}
                    disabled={
                      !options.collaboration ||
                      (status === "Approved" && !canApprove(results))
                    }
                    onClick={() =>
                      exchange(options.collaboration!, 0, {
                        kind: "review",
                        key,
                        status,
                        total: results.length,
                        passed: results.filter(Boolean).length,
                      }).catch(() => notify("Review rejected"))
                    }
                  >
                    {status}
                  </button>
                ),
              )}
            </div>
            {event?.data.kind === "review" && (
              <p>
                {event.data.passed}/{event.data.total} reported tests passed
              </p>
            )}
          </div>
        );
      }}
    </Candidate>
  );
}
