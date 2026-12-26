import { useState, useRef } from "react";
import type { Run, Recorder } from "./runtime";
import { maxBytes, importSession, exportSession } from "./session";
import { Outcome } from "./Explorer";
export function Sessions({
  recorder,
  runs,
  inspect,
}: {
  recorder: Recorder;
  runs: readonly Run[];
  inspect: (key: string) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [marks, set] = useState<string[]>([]);
  const [message, notify] = useState("");
  const [filter, search] = useState("");
  const filtered = runs.filter((r) =>
    [r.name, r.environment, r.key].some((v) =>
      v.toLowerCase().includes(filter.toLowerCase()),
    ),
  );
  const marked = filtered.filter((r) => marks.includes(r.key));
  function download(data: Run[]) {
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([exportSession(data)], { type: "application/json" }),
      );
      a.download = `rule-session-${Date.now()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      notify(`Exported ${data.length} executions`);
    } catch (e) {
      notify(String(e));
    }
  }
  return (
    <>
      <h2>Sessions · {filtered.length}</h2>
      <p>
        Exports include captured data and rule literals. Review before sharing.
      </p>
      <div className="tools">
        <button onClick={() => download(filtered)}>Export filtered</button>
        <button disabled={!marked.length} onClick={() => download(marked)}>
          Export bookmarks · {marked.length}
        </button>
        <button onClick={() => file.current?.click()}>Import JSON</button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            e.target.value = "";
            try {
              if (f.size > maxBytes) throw new Error("Session exceeds 8 MiB");
              importSession(recorder, await f.text());
              notify("Imported session");
            } catch (error) {
              notify(String(error));
            }
          }}
        />
        <label className="search">
          <input
            aria-label="Filter sessions"
            placeholder="Environment, rule or #…"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <p role="status">{message}</p>
      {filtered
        .slice(-200)
        .reverse()
        .map((r) => (
          <div key={r.key} className="tools">
            <button
              aria-pressed={marks.includes(r.key)}
              onClick={() =>
                set(
                  marks.includes(r.key)
                    ? marks.filter((k) => r.key !== k)
                    : [...marks, r.key],
                )
              }
            >
              ★ #{r.key}
            </button>
            <button onClick={() => inspect(r.key)}>
              {r.environment} · {r.name} · {new Date(r.at).toLocaleTimeString()}{" "}
              <Outcome run={r} />
            </button>
          </div>
        ))}
    </>
  );
}
