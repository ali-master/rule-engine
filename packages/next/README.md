# @usex/rule-engine-next

## Next.js App Router

In app/api/decision/route.ts export
`const POST = route(rule, authorize, value => schema.parse(value))`.
Use a server-owned rule and an async authorization callback. The Web Request
handler returns 403 before parsing, 400 on malformed input and a private
no-store JSON decision on success. Enforce body limits upstream and expose
only public result values. Evaluation errors reach the route error boundary.
