import type { StudioProps } from "./ui";
export default function Audit({ state }: StudioProps) {
  const rows = state.audit ?? [];
  return (
    <>
      <p>Local activity · {rows.length} / 300 · excludes payloads</p>
      {!rows.length && (
        <p>Pause and resume recording to see the first events.</p>
      )}
      {[...rows].reverse().map(({ action, at }, i) => (
        <div className="row" key={rows.length - i}>
          <time>{new Date(at).toLocaleTimeString()}</time>
          <b>{action}</b>
        </div>
      ))}
    </>
  );
}
