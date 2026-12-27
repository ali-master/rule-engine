const api = globalThis.chrome.devtools.inspectedWindow;
function refresh() {
  api.eval("window.__USEX_DECISIONS__?.()", (rows, error) => {
    const target = document.querySelector("main");
    target.replaceChildren();
    document.querySelector("p").textContent =
      error || !Array.isArray(rows)
        ? "Enable exposePanel in the development page"
        : `${rows.length} recent decisions`;
    if (error || !Array.isArray(rows)) return;
    for (const row of rows.slice(-100).reverse()) {
      if (
        typeof row?.name !== "string" ||
        !Number.isFinite(row.ms) ||
        typeof row.status !== "string" ||
        !Number.isInteger(row.checks)
      )
        continue;
      const card = document.createElement("article");
      const out = document.createElement("b");
      card.dataset.status = row.status;
      card.textContent = row.name;
      out.textContent = [
        row.status,
        `${row.checks} checks`,
        `${row.ms.toFixed(2)} ms`,
      ].join(" · ");
      card.append(out);
      target.append(card);
    }
  });
}
refresh();
setInterval(refresh, 1000);
