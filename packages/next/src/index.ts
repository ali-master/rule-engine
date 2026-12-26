import { RuleEngine } from "@usex/rule-engine";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
export function route(
  rule: RuleType,
  authorize: (request: Request) => Promise<boolean>,
  parse: (value: unknown) => CriteriaObject,
) {
  const run = RuleEngine.getInstance().compile(rule);
  return async function POST(request: Request) {
    if (!(await authorize(request))) return new Response(null, { status: 403 });
    let input: CriteriaObject;
    try {
      input = parse(await request.json());
      if (!input || typeof input !== "object" || Array.isArray(input))
        throw new Error("Expected object");
    } catch {
      return new Response(null, { status: 400 });
    }
    const { isPassed, value } = await run(input);
    return Response.json(
      { isPassed, value },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  };
}
