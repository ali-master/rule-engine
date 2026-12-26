import { useState, useEffect } from "react";
import type { StudioProps } from "./ui";
import { xray } from "../xray";
export default function Xray({ recorder, select }: StudioProps) {
  const [active, setActive] = useState(xray.has(recorder));
  useEffect(() => {
    const api = xray.get(recorder);
    if (api) api.select = select;
  }, [recorder, select]);
  return (
    <>
      <p>Highlight elements carrying data-rule-id across the page.</p>
      <button
        aria-pressed={active}
        onClick={() => {
          const api = xray.get(recorder);
          if (api) {
            api.stop();
            setActive(false);
          } else {
            xray.start(recorder, select);
            setActive(true);
          }
        }}
      >
        {active ? "Hide overlays" : "Show overlays"}
      </button>
    </>
  );
}
