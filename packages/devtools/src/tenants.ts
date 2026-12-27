import type { Run } from "./runtime";
export interface TenantSettings {
  limit: number;
  rules: string[];
}
export function createTenantInspector(
  scopes: ReadonlyMap<string, TenantSettings>,
  authorize: (request: Request) => Promise<string | undefined>,
) {
  interface Summary {
    id: string;
    duration: number;
    passed: boolean;
    error: boolean;
  }
  const buffers = new Map<string, Summary[]>();
  function scope(id: string) {
    const s = scopes.get(id);
    if (s && Number.isInteger(s.limit) && s.limit > 0 && s.limit <= 200)
      return s;
  }
  function report(id: string) {
    const s = scope(id);
    return s
      ? (buffers.get(id) ?? [])
          .filter((r) => s.rules.includes(r.id))
          .slice(-s.limit)
      : [];
  }
  return {
    push(id: string, r: Run) {
      const s = scope(id);
      if (!s || !s.rules.includes(r.id)) return false;
      buffers.set(
        id,
        [
          ...report(id),
          {
            id: r.id,
            duration: r.duration,
            passed: r.trace.result.isPassed,
            error: !!r.error,
          },
        ].slice(-s.limit),
      );
      return true;
    },
    purge(id: string) {
      buffers.delete(id);
    },
    async handle(req: Request) {
      const id = await authorize(req);
      const headers = { "Cache-Control": "no-store" };
      if (req.method !== "GET" || !id || !scope(id))
        return new Response(null, { status: 403, headers });
      const rows = report(id);
      return Response.json(
        {
          rows,
          report: {
            count: rows.length,
            errors: rows.filter((r) => r.error).length,
          },
        },
        { headers },
      );
    },
  };
}
