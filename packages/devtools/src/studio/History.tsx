import type { StudioProps } from "./ui";
import { Job } from "./ui";
import { historyStore } from "../history";
export default function History({ policy, options }: StudioProps) {
  return (
    <>
      <p>Stored in this browser · rule definitions only</p>
      {policy && (
        <Job
          label="Save revision"
          run={() => historyStore("save", policy, options.history)}
        />
      )}
      <Job label="List saved versions" run={() => historyStore("list")} />
      <Job label="Delete local history" run={() => historyStore("clear")} />
    </>
  );
}
