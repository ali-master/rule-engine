import type { Recorder } from "./runtime";
interface Layer {
  stop: () => void;
  select: (id: string) => void;
}
const layers = new WeakMap<Recorder, Layer>();
function start(recorder: Recorder, select: (id: string) => void) {
  layers.get(recorder)?.stop();
  const layer = document.createElement("div");
  layer.dataset.ruleOverlay = "";
  document.body.append(layer);
  function draw() {
    const { runs, policies } = recorder.getSnapshot();
    layer.replaceChildren();
    for (const el of document.querySelectorAll<HTMLElement>("[data-rule-id]")) {
      const id = el.dataset.ruleId!;
      const { top, left, width, height } = el.getBoundingClientRect();
      if (!width || !height || top > innerHeight || top + height < 0) continue;
      const r = [...runs].reverse().find((item) => item.id === id);
      const box = document.createElement("div");
      const button = document.createElement("button");
      const color = r?.error
        ? "#ff789b"
        : r?.trace.result.isPassed
          ? "#58e1b5"
          : "#e9b05d";
      box.style.cssText = `position:fixed;pointer-events:none;border-radius:8px;z-index:2147483644;outline:2px solid ${
        color
      };background:${color}18`;
      Object.assign(box.style, {
        top: `${top}px`,
        left: `${left}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      button.style.cssText = `position:absolute;pointer-events:auto;cursor:pointer;right:0;top:${
        top < 30 ? 0 : -22
      }px;color:${
        color
      };background:#171523;border:0;border-radius:5px;font:600 11px/20px system-ui`;
      button.textContent = `${
        policies.find((p) => p.id === id)?.name ?? id
      } · ${
        r?.error ??
        (r ? (r.trace.result.isPassed ? "Matched" : "Fallback") : "Waiting")
      }`;
      button.onclick = () => layers.get(recorder)?.select(id);
      box.append(button);
      layer.append(box);
    }
  }
  let frame = 0;
  function queue() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  const observer = new MutationObserver((records) => {
    if (records.some((e) => !layer.contains(e.target))) queue();
  });
  const off = recorder.subscribe(queue);
  const api = {
    select,
    stop() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      off();
      window.removeEventListener("scroll", queue, true);
      window.removeEventListener("resize", queue);
      layer.remove();
      layers.delete(recorder);
    },
  };
  layers.set(recorder, api);
  window.addEventListener("scroll", queue, true);
  window.addEventListener("resize", queue);
  draw();
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-rule-id", "hidden", "class", "style"],
  });
}
export const xray = {
  start,
  get: (r: Recorder) => layers.get(r),
  has: (r: Recorder) => layers.has(r),
};
