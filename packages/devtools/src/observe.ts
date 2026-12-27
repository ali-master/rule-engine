import { observeEvaluations } from "@usex/rule-engine";
export function observeMetrics({
  sampleRate = 0.01,
  maxPerMinute = 60,
  limit = 100,
} = {}) {
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate < 0 ||
    sampleRate > 1 ||
    ![maxPerMinute, limit].every(
      (x) => Number.isInteger(x) && x > 0 && x <= 10000,
    )
  )
    throw new Error("Invalid observation limits");
  const rows: {
    duration: number;
    mode: string;
    cache: string;
    error: boolean;
  }[] = [];
  let start = Date.now();
  let used = 0;
  const off =
    sampleRate === 0
      ? () => {}
      : observeEvaluations((e) => {
          if (e.phase === "start" || Math.random() >= sampleRate) return;
          const now = Date.now();
          if (now - start >= 60000) {
            start = now;
            used = 0;
          }
          if (used >= maxPerMinute) return;
          used++;
          rows.push({
            duration: Math.round(e.durationMs * 10) / 10,
            mode: e.mode,
            cache: e.cache,
            error: e.phase === "error",
          });
          if (rows.length > limit) rows.shift();
        });
  return {
    snapshot: () => rows.map((r) => ({ ...r })),
    destroy() {
      off();
      rows.length = 0;
    },
  };
}
