import type { Run } from "../runtime";
import type { StudioProps } from "./ui";
import { download } from "./Share";
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function report(rows: readonly Run[]) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Rule session</title><style>body{background:#0d1222;color:#edf2ff;max-width:900px;margin:6vh auto;padding:20px;font:16px/1.6 system-ui}details,input{padding:16px;border:1px solid #394562;border-radius:16px;margin:10px 0;background:#171e33;color:inherit}summary{cursor:pointer}b{color:#7eecc9}i{color:#ffb68f}</style><h1>Decision report · ${rows.length}</h1><input type="search" aria-label="Filter results" placeholder="Filter decisions…">${rows.map((r) => `<details><summary>${r.error ? "<i>Error</i>" : r.trace.result.isPassed ? "<b>Pass</b>" : "<i>Fail</i>"} · ${escape(r.name)} / ${escape(r.environment)} · ${r.duration.toFixed(2)} ms</summary><ol>${r.trace.steps.map((s) => `<li>${s.isPassed ? "✓" : "×"} ${escape(s.field ?? s.path)} · ${escape(s.operator ?? s.kind)} · ${s.durationMs.toFixed(3)} ms</li>`).join("")}</ol></details>`).join("")}<script>document.querySelector("input").oninput=function(){for(const row of document.querySelectorAll("details"))row.hidden=!row.textContent.toLowerCase().includes(this.value.toLowerCase())}</script></html>`;
}
export default function Report({ state }: StudioProps) {
  return (
    <>
      <p>
        {state.runs.length} decisions · searchable offline HTML with names and
        field paths. Values excluded.
      </p>
      <button
        disabled={!state.runs.length}
        className="primary"
        onClick={() => download(report(state.runs), "decisions.html")}
      >
        Download HTML
      </button>
    </>
  );
}
