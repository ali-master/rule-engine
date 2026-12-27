import { readSession } from "./session";
export function terminal(data: string, query: string) {
  return readSession(data)
    .filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
    .slice(-24)
    .map((x) =>
      [
        x.name
          .replace(/[\p{Cc}\p{Cf}]/gu, "")
          .slice(0, 40)
          .padEnd(41),
        x.error ? "ERROR" : x.trace.result.isPassed ? "MATCH" : "OTHER",
        `${x.duration.toFixed(2)} ms`,
        x.cache,
      ].join("  "),
    )
    .join("\n");
}
export function localURL(raw: string) {
  const url = new URL(raw);
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Expected a loopback URL");
  url.searchParams.set("tail", "1");
  return url;
}
