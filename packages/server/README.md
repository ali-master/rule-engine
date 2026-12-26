# Phase 22 — @usex/rule-engine-server

Set RULE_DIRECTORY to a private absolute path and RULE_TOKEN to an application secret. Run `node dist/start.js` to listen on 127.0.0.1 port 3099. Embedded hosts can call createServer(root, token) for a Hono application. Send Authorization with a Bearer token and JSON bodies up to 1 MiB.

- POST /rules/:id accepts `{ "expected": 0, "rule": { ... } }`. Use zero to create or the last revision to append. Returns a version with status 201. Conflicts return 409.
- GET /rules/:id lists revisions. Append /:version to read a snapshot.
- POST /rules/:id/:version/evaluate takes one input object and returns a decision. A missing version returns 404.

For local trusted administrators only. One token can save and test any revision including drafts and all changes are attributed to api. Keep the service private. Apply authorization and approval enforcement in a host before serving production decisions. No deployment occurs during setup.

Build workspace dependencies from the root with `bun run build`. Run `bun run test:types`, `bun run test:unit` and `bun run build` in this directory to verify the adapter.
