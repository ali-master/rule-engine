import type { StudioProps } from "./ui";
import type { Run } from "../runtime";
import { useRef } from "react";
import { Job } from "./ui";
export function caption(rows: readonly Run[]) {
  const r = rows.at(-1);
  return `${rows.length} decisions · ${
    rows.filter((x) => x.error).length
  } errors\n${
    r
      ? `${r.name} · ${
          r.error ? "Error" : r.trace.result.isPassed ? "Match" : "Fallback"
        }`
      : "Waiting"
  }`;
}
export default function Pip({ recorder }: StudioProps) {
  const ref = useRef<Window | null>(null);
  return (
    <Job
      label="Float monitor"
      run={async () => {
        const api = (
          window as Window & {
            documentPictureInPicture?: {
              requestWindow: (o: {
                width: number;
                height: number;
              }) => Promise<Window>;
            };
          }
        ).documentPictureInPicture;
        ref.current?.close();
        const win = api
          ? await api.requestWindow({ width: 340, height: 135 })
          : window.open("", "_blank", "popup,width=340,height=135");
        if (!win) throw new Error("Popup blocked");
        ref.current = win;
        win.document.title = "Rule monitor";
        const body = win.document.body;
        body.style.cssText =
          "background:linear-gradient(120deg,#17132e,#09212a);color:#abfce5;font:600 17px/2 system-ui;white-space:pre-wrap;padding:14px";
        function draw() {
          body.textContent = caption(recorder.getSnapshot().runs);
        }
        draw();
        const off = recorder.subscribe(draw);
        win.addEventListener("pagehide", off, { once: true });
        return api ? "Floating" : "Popup fallback";
      }}
    />
  );
}
