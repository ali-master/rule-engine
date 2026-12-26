import type { DevtoolsPlugin } from "./plugins";
import { readSession } from "./session";
export function remoteDevtools({
  url,
  token,
  interval = 1000,
}: {
  url: string;
  token: () => string | Promise<string>;
  interval?: number;
}): DevtoolsPlugin {
  return {
    id: "usex.server",
    setup({ recorder, notify }) {
      const endpoint = new URL(url, location.href);
      if (
        location.origin !== endpoint.origin ||
        !["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname)
      )
        throw new Error("Use a same-origin loopback endpoint");
      let timer: ReturnType<typeof setTimeout>;
      let disconnected = false;
      const controller = new AbortController();
      async function refresh() {
        try {
          if (recorder.getSnapshot().paused) return;
          const auth = await token();
          const response = await fetch(endpoint, {
            headers: { Authorization: `Bearer ${auth}` },
            credentials: "omit",
            redirect: "error",
            cache: "no-store",
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const rows = readSession(await response.text());
          if (controller.signal.aborted || recorder.getSnapshot().paused)
            return;
          recorder.append(rows);
          if (rows.length) {
            endpoint.searchParams.set(
              "instance",
              response.headers.get("X-Rule-Instance") ?? "",
            );
            endpoint.searchParams.set("after", rows.at(-1)!.key);
          }
          if (disconnected) notify("Server reconnected");
          disconnected = false;
        } catch {
          if (!disconnected && !controller.signal.aborted)
            notify("Server unavailable · retrying");
          disconnected = true;
        } finally {
          if (!controller.signal.aborted)
            timer = setTimeout(refresh, Math.max(250, interval));
        }
      }
      void refresh();
      return () => {
        controller.abort();
        clearTimeout(timer);
      };
    },
  };
}
