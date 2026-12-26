import type { StudioProps } from "./ui";
export function editorLink(ide: string, root: string, source: string) {
  const base = root.replace(/\/$/, "");
  if (!/^\/(?!\/)/.test(base) || /[?#\\\p{Cc}]/u.test(base + source) || !source)
    return;
  const [, path = "", line = "1", column = "1"] =
    source.match(/^([^:]+)(?::([1-9]\d*))?(?::([1-9]\d*))?$/) ?? [];
  if (!path || path.startsWith("//") || path.split("/").includes("..")) return;
  const file = path.startsWith(`${base}/`)
    ? path
    : `${base}/${path.replace(/^\//, "")}`;
  if (ide === "webstorm")
    return `webstorm://open?file=${encodeURIComponent(file)}&line=${
      line
    }&column=${column}`;
  if (ide === "vscode" || ide === "cursor")
    return `${ide}://file${file.split("/").map(encodeURIComponent).join("/")}:${
      line
    }:${column}`;
}
export default function Editor({ run, options }: StudioProps) {
  const source = run?.source;
  if (!source)
    return (
      <p>
        Register source with a file path and optional line:column to enable
        editor links.
      </p>
    );
  return (
    <>
      <pre>{source}</pre>
      {options.openEditor && (
        <button onClick={() => options.openEditor?.(source)}>
          Open in editor
        </button>
      )}
      {!options.ide?.root && (
        <p>Set ide.root to the absolute workspace directory.</p>
      )}
      <div className="tools">
        {["vscode", "webstorm", "cursor"].map((ide) => {
          const link = editorLink(ide, options.ide?.root ?? "", source);
          return (
            <button
              key={ide}
              disabled={!link}
              onClick={() => {
                if (link) window.location.assign(link);
              }}
            >
              {ide}
            </button>
          );
        })}
      </div>
    </>
  );
}
