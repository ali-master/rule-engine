import { readSession, exportSession } from "./session";
import type { Recorder } from "./runtime";
export const frameChannel = "usex.rule-devtools.v1";
type Port = Pick<
  MessagePort,
  "addEventListener" | "removeEventListener" | "postMessage"
>;
export function publishRuns(recorder: Recorder, port: Port) {
  const instance = crypto.randomUUID();
  let last = recorder.getSnapshot().runs.at(-1)?.key;
  function send(start: number) {
    const rows = recorder.getSnapshot().runs.slice(start);
    if (rows.length)
      port.postMessage({
        type: frameChannel,
        instance,
        data: exportSession(rows),
      });
  }
  function hello(e: MessageEvent) {
    if (e.data === frameChannel) send(-100);
  }
  port.addEventListener("message", hello);
  const off = recorder.subscribe(() => {
    const { runs } = recorder.getSnapshot();
    if (last === runs.at(-1)?.key) return;
    let start = runs.length;
    while (start > 0 && runs[start - 1].key !== last) start--;
    last = runs.at(-1)?.key;
    send(start);
  });
  return () => {
    off();
    port.removeEventListener("message", hello);
  };
}
export function receiveRuns(
  recorder: Recorder,
  port: Port,
  onError?: (error: unknown) => void,
) {
  const seen = new Map<string, number>();
  function receive(e: MessageEvent) {
    const msg = e.data;
    if (
      msg?.type !== frameChannel ||
      typeof msg.instance !== "string" ||
      typeof msg.data !== "string" ||
      recorder.getSnapshot().paused
    )
      return;
    try {
      const last = seen.get(msg.instance) ?? 0;
      const rows = readSession(msg.data).filter((r) => Number(r.key) > last);
      recorder.append(rows);
      if (rows.length) seen.set(msg.instance, Number(rows.at(-1)!.key));
      if (seen.size > 100) seen.delete(seen.keys().next().value!);
    } catch (e) {
      onError?.(e);
    }
  }
  port.addEventListener("message", receive);
  port.postMessage(frameChannel);
  return () => port.removeEventListener("message", receive);
}
