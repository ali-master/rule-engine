import type { ServerResponse, IncomingMessage } from "node:http";
import { timingSafeEqual, randomUUID } from "node:crypto";
import { createRecorder } from "./runtime";
import type { RecordingOptions } from "./runtime";
import { exportSession } from "./session";
export interface ServerOptions extends RecordingOptions {
  origin: string;
  token: string;
}
export function createDevtoolsServer(options: ServerOptions) {
  const { origin, token } = options;
  const url = new URL(origin);
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.origin !== origin ||
    !["http:", "https:"].includes(url.protocol)
  )
    throw new Error("Provide an exact loopback origin");
  if (!/^[\w.~-]{24,}$/.test(token))
    throw new Error(
      "Supply a random development token of at least 24 characters",
    );
  const recorder = createRecorder({ environment: "server", ...options });
  const instance = randomUUID();
  const expected = Buffer.from(`Bearer ${token}`);
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "X-Rule-Instance": instance,
  };
  function handle(req: Request) {
    const requestURL = new URL(req.url);
    const supplied = Buffer.from(req.headers.get("authorization") ?? "");
    if (
      options.enabled === false ||
      req.method !== "GET" ||
      requestURL.origin !== origin ||
      (req.headers.get("origin") ?? origin) !== origin ||
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    )
      return new Response(null, {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      });
    const after =
      requestURL.searchParams.get("instance") === instance
        ? Number(requestURL.searchParams.get("after"))
        : 0;
    const runs = recorder.getSnapshot().runs;
    const rows =
      requestURL.searchParams.get("tail") === "1"
        ? runs.slice(-200)
        : runs.filter((r) => Number(r.key) > after).slice(0, 200);
    try {
      return new Response(exportSession(rows), { headers });
    } catch {
      return new Response(null, { status: 413 });
    }
  }
  async function middleware(req: IncomingMessage, res: ServerResponse) {
    if (req.headers.host !== url.host || !req.url?.startsWith("/")) {
      res.writeHead(403).end();
      return;
    }
    const request = new Request(origin + req.url, {
      method: "GET",
      headers: {
        authorization: req.headers.authorization ?? "",
        origin: req.headers.origin ?? origin,
      },
    });
    const result =
      req.method === "GET"
        ? handle(request)
        : new Response(null, { status: 405 });
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(await result.text());
  }
  return {
    recorder,
    fetch: handle,
    GET: handle,
    middleware,
    hono: (c: { req: { raw: Request } }) => handle(c.req.raw),
    destroy: recorder.destroy,
    onModuleDestroy: recorder.destroy,
  };
}
export const RULE_DEVTOOLS = Symbol("RULE_DEVTOOLS");
export class RuleDevtoolsModule {
  static register(options: ServerOptions) {
    const createServer = () => createDevtoolsServer(options);
    return {
      module: RuleDevtoolsModule,
      providers: [
        {
          provide: RULE_DEVTOOLS,
          useFactory: createServer,
        },
      ],
      exports: [RULE_DEVTOOLS],
    };
  }
}
