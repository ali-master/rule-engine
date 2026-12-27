import type { Recorder } from "./runtime";
export function exposePanel(r: Recorder, host: Window) {
  const key = "__USEX_DECISIONS__";
  if (Object.hasOwn(host, key)) throw new Error("Bridge already active");
  const read = () =>
    r
      .getSnapshot()
      .runs.slice(-100)
      .map((row) => ({
        id: row.id,
        name: row.name,
        ms: row.duration,
        checks: row.trace.steps.length,
        status: row.error
          ? "Error"
          : row.trace.result.isPassed
            ? "Matched"
            : "Fallback",
      }));
  Object.defineProperty(host, key, { value: read, configurable: true });
  return () => {
    if (Reflect.get(host, key) === read) Reflect.deleteProperty(host, key);
  };
}
