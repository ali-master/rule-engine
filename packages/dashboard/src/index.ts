import { useSyncExternalStore, useState, createElement as h } from "react";

export interface Revision {
  id: string;
  version: number;
  stage: "draft" | "review" | "approved" | "published";
}
export interface Management {
  rows: readonly Revision[];
  advance: (row: Revision) => Promise<void>;
  rollback: (row: Revision, expected: number) => Promise<void>;
}
export function RuleDashboard({ rows, advance, rollback }: Management) {
  const [search, filter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function submit(task: () => Promise<void>) {
    setBusy(true);
    setError(false);
    try {
      await task();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  const latest = new Map<string, number>();
  for (const row of rows)
    latest.set(row.id, Math.max(latest.get(row.id) ?? 0, row.version));
  const visible = rows
    .filter((r) => r.id.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.id.localeCompare(b.id) || b.version - a.version);
  return h(
    "section",
    {
      style: {
        fontFamily: "system-ui",
        padding: 24,
        maxWidth: 960,
        margin: "auto",
        color: "#142b40",
        background: "#f5f8fc",
        borderRadius: 16,
      },
    },
    h("h2", null, "Policy versions"),
    h(
      "label",
      null,
      "Filter by policy ",
      h("input", {
        type: "search",
        value: search,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
          filter(e.target.value),
      }),
    ),
    error &&
      h(
        "p",
        { role: "alert" },
        "Action failed. Refresh versions and check permissions.",
      ),
    h(
      "table",
      { style: { width: "100%", textAlign: "left", borderSpacing: 10 } },
      h("caption", null, `${visible.length} revisions`),
      h(
        "thead",
        null,
        h(
          "tr",
          null,
          ...["Policy", "Revision", "Stage", "Action"].map((s) =>
            h("th", { key: s, scope: "col" }, s),
          ),
        ),
      ),
      h(
        "tbody",
        null,
        ...visible.map((row) => {
          const current = latest.get(row.id)!;
          const old = current !== row.version;
          return h(
            "tr",
            { key: `${row.id}:${row.version}` },
            h("th", { scope: "row" }, row.id),
            h("td", null, `v${row.version}`),
            h("td", null, row.stage),
            h(
              "td",
              null,
              old || row.stage !== "published"
                ? h(
                    "button",
                    {
                      disabled: busy,
                      onClick: () =>
                        submit(() =>
                          old ? rollback(row, current) : advance(row),
                        ),
                    },
                    old
                      ? "Restore as new draft"
                      : {
                          draft: "Submit for review",
                          review: "Approve",
                          approved: "Publish",
                          published: "Published",
                        }[row.stage],
                  )
                : "Current",
            ),
          );
        }),
      ),
    ),
  );
}
export interface Metrics {
  id: string;
  count: number;
  passed: number;
  failed: number;
  errors: number;
  durationMs: number;
  cost: number;
}
export function monitor() {
  let rows: readonly Metrics[] = [];
  const listeners = new Set<() => void>();
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    snapshot: () => rows,
    async measure<T extends { isPassed: boolean }>(
      id: string,
      run: () => Promise<T>,
      cost = 0,
    ) {
      if (!id.trim() || !Number.isFinite(cost) || cost < 0)
        throw new Error("Invalid metric");
      const start = performance.now();
      let outcome: "passed" | "failed" | "errors" = "errors";
      try {
        const result = await run();
        outcome = result.isPassed ? "passed" : "failed";
        return result;
      } finally {
        const elapsed = performance.now() - start;
        const prev = rows.find((row) => row.id === id) ?? {
          id,
          count: 0,
          passed: 0,
          failed: 0,
          errors: 0,
          durationMs: 0,
          cost: 0,
        };
        const row = Object.freeze({
          ...prev,
          count: prev.count + 1,
          [outcome]: prev[outcome] + 1,
          durationMs: prev.durationMs + elapsed,
          cost: prev.cost + cost,
        });
        rows = Object.freeze(
          [...rows.filter((item) => item.id !== id), row].sort((a, b) =>
            a.id.localeCompare(b.id),
          ),
        );
        for (const listener of listeners) listener();
      }
    },
  };
}
export function ObservabilityDashboard({
  source,
  unit = "credits",
}: {
  source: ReturnType<typeof monitor>;
  unit?: string;
}) {
  const rows = useSyncExternalStore(
    source.subscribe,
    source.snapshot,
    source.snapshot,
  );
  const total = rows.reduce((n, r) => n + r.count, 0);
  return h(
    "section",
    {
      style: {
        fontFamily: "system-ui",
        padding: 24,
        borderRadius: 16,
        background: "#102735",
        color: "#f0fafb",
        overflowX: "auto",
      },
    },
    h("h2", null, "Live policy metrics"),
    h(
      "p",
      { role: "status" },
      total ? `${total} evaluations` : "Waiting for decisions",
    ),
    h(
      "table",
      {
        style: {
          width: "100%",
          textAlign: "left",
          borderSpacing: 12,
          fontVariantNumeric: "tabular-nums",
        },
      },
      h("caption", null, "Cumulative measurements by policy"),
      h(
        "thead",
        null,
        h(
          "tr",
          null,
          ...[
            "Policy",
            "Passed",
            "Failed",
            "Errors",
            "Mean ms",
            `Cost (${unit})`,
            "Pass rate",
          ].map((label) => h("th", { key: label, scope: "col" }, label)),
        ),
      ),
      h(
        "tbody",
        null,
        ...rows.map((row) =>
          h(
            "tr",
            { key: row.id },
            h("th", { scope: "row" }, row.id),
            h("td", null, row.passed),
            h("td", null, row.failed),
            h(
              "td",
              { style: { color: row.errors ? "#ffbb90" : "inherit" } },
              row.errors,
            ),
            h("td", null, (row.durationMs / row.count).toFixed(2)),
            h("td", null, row.cost.toFixed(4)),
            h(
              "td",
              null,
              h("meter", {
                min: 0,
                max: row.count,
                value: row.passed,
                "aria-label": `${row.id} pass rate`,
              }),
              ` ${((100 * row.passed) / row.count).toFixed(1)}%`,
            ),
          ),
        ),
      ),
    ),
  );
}
