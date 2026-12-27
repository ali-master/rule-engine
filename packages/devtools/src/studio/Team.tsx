import type { StudioProps } from "./ui";
import { milliseconds } from "../model";
import { useSyncExternalStore } from "react";
import { room } from "../team";
export default function Team({ recorder, options }: StudioProps) {
  const feed = room(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read);
  return (
    <div className="scene">
      <small>
        {options.collaboration
          ? "Shared decisions"
          : "Configure collaboration to connect"}
      </small>
      {events
        .slice()
        .reverse()
        .map(
          ({ seq, data, by }) =>
            data.kind === "run" && (
              <div className="heat" key={seq}>
                <strong>
                  {by} · {data.id}
                </strong>
                <span>{data.steps.map((x) => (x ? "●" : "○")).join("")}</span>
                <code className={data.passed ? "ok" : "warn"}>
                  {milliseconds(data.duration)} ms
                </code>
              </div>
            ),
        )}
    </div>
  );
}
