import { useState, createElement as h } from "react";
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
