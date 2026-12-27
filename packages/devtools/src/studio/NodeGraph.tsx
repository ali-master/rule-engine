import type { ReactNode } from "react";
export function NodeGraph({
  paths,
  node,
}: {
  paths: string[];
  node: (path: string) => ReactNode;
}) {
  const children = new Map<string, string[]>();
  const keys = new Set(paths.filter(Boolean));
  for (const path of keys) {
    let parent = path;
    do {
      parent = parent.slice(0, Math.max(0, parent.lastIndexOf(".")));
    } while (parent && !keys.has(parent));
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent)!.push(path);
  }
  function level(parent: string): ReactNode {
    const list = children.get(parent);
    return (
      list && (
        <ul>
          {list.map((path) => (
            <li key={path}>
              {node(path)}
              {level(path)}
            </li>
          ))}
        </ul>
      )
    );
  }
  return <div className="node-tree">{level("")}</div>;
}
