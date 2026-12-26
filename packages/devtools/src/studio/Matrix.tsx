import { fields } from "./Galaxy";
import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
export function matrix(s: Snapshot) {
  const cols = [...fields(s)];
  return {
    keys: cols.map(([f]) => f),
    rows: s.policies.map((p) => ({
      p,
      cells: cols.map(([, ids]) => ids.has(p.id)),
    })),
  };
}
export default function Matrix({ state, select }: StudioProps) {
  const { keys, rows } = matrix(state);
  return (
    <div style={{ overflow: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>Rule</th>
            {keys.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, cells }) => (
            <tr key={p.id}>
              <th>
                <button onClick={() => select(p.id)}>{p.name}</button>
              </th>
              {cells.map((v, i) => (
                <td key={i} className={v ? "ok" : ""}>
                  {v ? "●" : "·"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
