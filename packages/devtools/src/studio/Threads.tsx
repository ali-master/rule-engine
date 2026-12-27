import type { StudioProps } from "./ui";
import { json } from "../model";
import { useSyncExternalStore, useState } from "react";
import { room, exchange } from "../team";
import type { Packet } from "../room";
export function threads(events: Packet[], target: string) {
  const result = new Map<string, { resolved: boolean; messages: string[] }>();
  for (const { by, data } of events)
    if (data.kind === "comment" && data.target === target) {
      const t = result.get(data.thread) ?? {
        resolved: false,
        messages: [] as string[],
      };
      if (data.text) t.messages.push(`${by} · ${data.text}`);
      t.resolved = data.resolved;
      result.set(data.thread, t);
    }
  return result;
}
export default function Threads({
  recorder,
  options,
  run,
  notify,
}: StudioProps) {
  const feed = room(recorder);
  const events = useSyncExternalStore(feed.subscribe, feed.read);
  const [path, setPath] = useState("$");
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const config = options.collaboration;
  if (!config || !run) return <p>Join a room and select a run.</p>;
  const target = json([run.id, run.revision, path]);
  async function post(thread: string, resolved: boolean, message = "") {
    try {
      await exchange(config!, 0, {
        kind: "comment",
        target,
        thread,
        text: message,
        resolved,
      });
      setText("");
      setReply("");
    } catch {
      notify("Comment rejected");
    }
  }
  return (
    <>
      <div className="tracks">
        {["$", ...run.trace.steps.map((s) => s.path)].map((x) => (
          <button
            key={x}
            aria-pressed={x === path}
            onClick={() => {
              setPath(x);
              setReply("");
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {[...threads(events, target)].map(([id, t]) => (
        <div className="scene" key={id}>
          {t.messages.map((m, i) => (
            <p key={i}>
              {m
                .split(/(@\w+)/)
                .map((w, j) =>
                  w.startsWith("@") ? <mark key={j}>{w}</mark> : w,
                )}
            </p>
          ))}
          <div className="tools">
            <button onClick={() => setReply(id)}>Reply</button>
            <button onClick={() => post(id, !t.resolved)}>
              {t.resolved ? "Reopen" : "Resolve"}
            </button>
          </div>
        </div>
      ))}
      <textarea
        aria-label="Message"
        maxLength={1000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        disabled={!text.trim()}
        onClick={() => post(reply || crypto.randomUUID(), false, text)}
      >
        {reply ? "Send reply" : "Start thread"}
      </button>
    </>
  );
}
