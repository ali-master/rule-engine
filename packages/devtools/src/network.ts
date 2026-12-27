import type { Recorder } from "./runtime";
interface Entry {
  at: number;
  id: string;
  method: string;
  path: string;
  ms: number;
  status: number;
}
function feed() {
  let data: Entry[] = [];
  const listeners = new Set<() => void>();
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    rows: () => data,
    push(row: Entry) {
      data = [row, ...data.slice(0, 199)];
      listeners.forEach((f) => f());
    },
  };
}
const feeds = new WeakMap<Recorder["getSnapshot"], ReturnType<typeof feed>>();
export function network(r: Recorder) {
  let value = feeds.get(r.getSnapshot);
  if (!value) {
    value = feed();
    feeds.set(r.getSnapshot, value);
  }
  return value;
}
export async function tracedFetch(r: Recorder, id: string, request: Request) {
  const url = new URL(request.url);
  if (url.origin !== location.origin || !/^[\w.:-]{1,128}$/.test(id))
    throw new Error("Expected same-origin URL and opaque ID");
  const req = new Request(request, { redirect: "error" });
  req.headers.set("X-Rule-Trace", id);
  const at = Date.now();
  const start = performance.now();
  let status = 0;
  try {
    const result = await fetch(req);
    status = result.status;
    return result;
  } finally {
    network(r).push({
      at,
      id,
      method: req.method,
      path: url.pathname,
      ms: performance.now() - start,
      status,
    });
  }
}
