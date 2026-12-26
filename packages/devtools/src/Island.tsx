import { useState, useEffect } from "react";
import { Zap, TriangleAlert, Layers, ChevronUp } from "lucide-react";
import type { Run } from "./runtime";
import { milliseconds } from "./model";
export function islandStatus(run: Run | undefined, limit: number) {
  return run?.error
    ? "error"
    : run && run.duration >= limit
      ? "slow"
      : "normal";
}
export function Island({
  latest,
  limit,
  live,
  count,
}: {
  latest?: Run;
  limit: number;
  live: string;
  count?: number;
}) {
  const [dismissed, setDismissed] = useState("");
  const key = latest?.key;
  useEffect(() => {
    if (!key) return;
    const id = setTimeout(setDismissed, 4000, key);
    return () => clearTimeout(id);
  }, [key]);
  const mode = key === dismissed ? "normal" : islandStatus(latest, limit);
  const Icon =
    mode === "error" ? TriangleAlert : mode === "slow" ? Zap : Layers;
  return (
    <span className={`island ${mode}`} aria-live="polite">
      <span className="logo">
        <Icon />
      </span>
      <strong>{mode === "normal" ? "Rules" : latest?.name}</strong>
      {mode === "normal" ? (
        <>
          {count !== undefined && <b className="count">{count}</b>}
          <i />
          {live}
        </>
      ) : (
        <code>{latest?.error ?? `${milliseconds(latest!.duration)} ms`}</code>
      )}
      <ChevronUp />
    </span>
  );
}
