import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
import { useState, useEffect } from "react";
import { z } from "zod";
export interface Endpoint {
  name: string;
  endpoint: string;
  token: () => string | Promise<string>;
}
const summary = z.object({
  rows: z
    .array(
      z.object({
        id: z.string().max(120),
        duration: z.number().nonnegative(),
        passed: z.boolean(),
        error: z.boolean(),
      }),
    )
    .max(200),
});
export async function connect(endpoint: Endpoint, signal: AbortSignal) {
  const url = new URL(endpoint.endpoint, location.href);
  if (
    url.origin !== location.origin ||
    url.username ||
    url.password ||
    (url.protocol !== "https:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  )
    throw new Error("Use a trusted same-origin endpoint");
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${await endpoint.token()}` },
    signal,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok) throw new Error("Access denied");
  return summary.parse(await res.json()).rows;
}
function Service({ endpoint }: { endpoint: Endpoint }) {
  const [live, setLive] = useState(false);
  const [data, setData] = useState<z.infer<typeof summary>["rows"]>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const rows = await connect(endpoint, controller.signal);
        if (!controller.signal.aborted) {
          setData(rows);
          setError("");
          timer = setTimeout(poll, 5000);
        }
      } catch {
        if (!controller.signal.aborted) {
          setData(undefined);
          setError("Disconnected");
          setLive(false);
        }
      }
    }
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [live, endpoint]);
  return (
    <section className="scene">
      <small>{endpoint.name}</small>
      <button
        aria-pressed={live}
        onClick={() => {
          setData(undefined);
          setLive(!live);
        }}
      >
        {live ? "Stop" : "Connect"}
      </button>
      {error}
      {data && <Code title={`${data.length} remote decisions`} value={data} />}
    </section>
  );
}
export default function Hub({ options }: StudioProps) {
  return options.remotes?.length ? (
    <div className="deck">
      {options.remotes.map((x) => (
        <Service key={x.name} endpoint={x} />
      ))}
    </div>
  ) : (
    <p>Configure remotes for authorized services.</p>
  );
}
