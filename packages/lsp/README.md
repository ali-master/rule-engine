# @usex/rule-engine-lsp

## Language server

Run `node packages/lsp/dist/server.js --stdio` from an LSP client after
building. Restrict its selector to *.rule.json. Full text sync validates
opened and changed files, reports the first error at document start and clears
it on close. Request completions inside operator strings for built-in names.
Use attach(connection) with a custom transport. Never log to protocol stdout.
