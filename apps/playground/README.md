# Phase 8 — Rule playground

From the repository root use Bun to install the lockfile, build dependencies and start the local Vite application.

```sh
bun install --frozen-lockfile
bun run build
cd apps/playground
bun run dev
```

Open the printed local URL. Click Run rule to evaluate the sample. Set total to 50 in Input JSON and run again to see the fallback. Inspect the result, elapsed time including validation, decision overlay and generated JavaScript. Visual builder imports the current rule. Use edited rule copies the draft back into the JSON editor. Cancel discards visual edits. Run again after editing. Both documents need valid JSON with one input object.

Copy link with data writes a snapshot to the clipboard in a secure context such as localhost. Open it in a new tab to load both drafts without executing them. The fragment is visible in the clipboard, browser history and to all link recipients. Use small public examples only. Never run untrusted rules. This demo runs on the browser main thread with no sandbox. It has no server persistence or authentication.

Run `bun run test:unit` for parsing, link encoding and code generation. Use `bun run build` then `bunx --no-install vite preview` to repeat the example against production assets. Serve dist from a static site root.
