import type { StudioProps } from "./ui";
import { useState, useRef, useEffect } from "react";
export function appendFrame(
  frames: { key: string; url: string }[],
  key: string,
  url: string,
) {
  return [...frames, { key, url }].slice(-40);
}
export default function Filmstrip({ recorder, state, inspect }: StudioProps) {
  const [frames, setFrames] = useState<{ key: string; url: string }[]>([]);
  const [pending, setPending] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef(() => {});
  useEffect(() => () => stopRef.current(), []);
  async function start() {
    setPending(true);
    const video = videoRef.current!;
    try {
      const media = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const stop = () => media.getTracks().forEach((t) => t.stop());
      if (!videoRef.current) {
        stop();
        return;
      }
      video.srcObject = media;
      stopRef.current = stop;
      await video.play();
      if (!videoRef.current) {
        stop();
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = 220;
      canvas.height = 124;
      let last = recorder.getSnapshot().runs.at(-1)?.key;
      const off = recorder.subscribe(() => {
        const rows = recorder.getSnapshot().runs;
        const key = rows.at(-1)?.key;
        if (!key || key === last || video.readyState < 2) return;
        const i = rows.findIndex((r) => r.key === last);
        last = key;
        canvas.getContext("2d")?.drawImage(video, 0, 0, 220, 124);
        const image = canvas.toDataURL("image/jpeg", 0.7);
        setFrames((prev) =>
          rows
            .slice(i + 1)
            .slice(-40)
            .reduce((a, r) => appendFrame(a, r.key, image), prev),
        );
      });
      stopRef.current = () => {
        off();
        stop();
        video.srcObject = null;
        setLive(false);
      };
      media.getVideoTracks()[0].onended = stopRef.current;
      setLive(true);
      setError("");
    } catch (e) {
      stopRef.current();
      setError(String(e));
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <video muted hidden ref={videoRef} />
      <p>Share only your development tab. Captures visible text.</p>
      <button
        disabled={pending}
        onClick={live ? () => stopRef.current() : start}
      >
        {live ? "Stop capture" : "Start capture"}
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="tracks">
        {frames.map((x) => (
          <button
            key={x.key}
            disabled={!state.runs.some((r) => r.key === x.key)}
            onClick={() => inspect(x.key)}
          >
            <img alt={`Frame ${x.key}`} width={156} src={x.url} />#{x.key}
          </button>
        ))}
      </div>
    </>
  );
}
