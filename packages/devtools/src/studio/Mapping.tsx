import { TraceMap, originalPositionFor } from "@jridgewell/trace-mapping";
import type { SourceMapInput } from "@jridgewell/trace-mapping";
import type { StudioProps } from "./ui";
export function mapped(stack: string, maps: Record<string, SourceMapInput>) {
  return stack.split("\n").flatMap((frame) => {
    const hit = frame.trim().match(/(?:^|[\s(@])([^\s()@]+):(\d+):(\d+)\)?$/);
    if (!hit) return [];
    const [, file, line, column] = hit;
    try {
      const map =
        maps[file] ?? maps[new URL(file, "http://localhost").pathname];
      if (map) {
        const pos = originalPositionFor(new TraceMap(map), {
          line: Number(line),
          column: Number(column) - 1,
        });
        if (pos.source != null && pos.column != null)
          return [
            {
              frame,
              original: `${pos.source}:${pos.line}:${pos.column + 1}`,
            },
          ];
      }
    } catch {
      /* Leave the generated location visible. */
    }
    return [{ frame, original: "" }];
  });
}
export default function Mapping({ options, run }: StudioProps) {
  const frames = mapped(run?.stack ?? "", options.sourceMaps ?? {});
  return (
    <>
      <h3>Definition</h3>
      <pre>
        {run?.source && !run.stack?.includes(run.source)
          ? run.source
          : "Register a source file to locate the definition."}
      </pre>
      <h3>Call sites</h3>
      {!frames.length && (
        <p>Enable discovery.captureSource and evaluate again.</p>
      )}
      {frames.map(({ frame, original }, i) => (
        <details key={i}>
          <summary>{original || frame}</summary>
          <pre>{frame}</pre>
          {original && options.openEditor && (
            <button onClick={() => options.openEditor?.(original)}>
              Open original
            </button>
          )}
        </details>
      ))}
    </>
  );
}
