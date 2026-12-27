import { workspace, window, Range, commands } from "vscode";
import type { ExtensionContext } from "vscode";
import { decoration } from "./editorStats";
import { readSession, maxBytes } from "./session";
export function activate(ctx: ExtensionContext) {
  let rows: ReturnType<typeof readSession> = [];
  const style = window.createTextEditorDecorationType({
    after: { color: "#9c86ff", margin: "0 0 0 2em" },
  });
  function refresh() {
    for (const editor of window.visibleTextEditors) {
      const marks = [];
      for (let n = 0; n < editor.document.lineCount; n++) {
        const line = editor.document.lineAt(n);
        const text = decoration(line.text, rows);
        if (text)
          marks.push({
            range: new Range(line.range.end, line.range.end),
            renderOptions: { after: { contentText: text } },
          });
      }
      editor.setDecorations(style, marks);
    }
  }
  ctx.subscriptions.push(
    style,
    window.onDidChangeVisibleTextEditors(refresh),
    workspace.onDidChangeTextDocument(refresh),
    commands.registerCommand("usex.loadRecording", async () => {
      const file = (
        await window.showOpenDialog({
          canSelectMany: false,
          filters: { Recording: ["json"] },
        })
      )?.[0];
      if (!file) return;
      try {
        if ((await workspace.fs.stat(file)).size > maxBytes)
          throw new Error("Session too large");
        rows = readSession(
          new TextDecoder().decode(await workspace.fs.readFile(file)),
        );
        refresh();
      } catch (e) {
        void window.showErrorMessage(String(e));
      }
    }),
  );
}
