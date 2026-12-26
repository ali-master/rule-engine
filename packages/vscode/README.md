# @usex/rule-engine-vscode

## Live validation

Build this workspace and launch VS Code with
`code --extensionDevelopmentPath="$PWD/packages/vscode"` from the repository root.
Open a *.rule.json document in JSON mode. On open and edit the Problems view
shows the first parse or validation failure on line one. Correcting or closing
clears the diagnostic. Files are read in memory and rules never execute.
Keep the core workspace dependency installed for local development.
