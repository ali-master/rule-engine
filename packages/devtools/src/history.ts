import type { Policy } from "./runtime";
import type { DevtoolsPlugin } from "./plugins";
export interface HistoryOptions {
  maxVersions?: number;
  maxBytes?: number;
}
export function historyStore(
  action: "save" | "clear" | "list",
  policy?: Policy,
  config: HistoryOptions = {},
  factory = indexedDB,
): Promise<Policy[]> {
  return new Promise((resolve, reject) => {
    const request = factory.open("usex.rule-history", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("versions");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("versions", "readwrite");
      const store = tx.objectStore("versions");
      const read = store.get("catalog");
      let rows: Policy[] = [];
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      tx.oncomplete = () => {
        db.close();
        resolve(rows);
      };
      read.onsuccess = () => {
        if (action === "clear") {
          store.clear();
          return;
        }
        rows = read.result ?? [];
        if (action === "save" && policy) {
          const { id, group, name, revision, rule } = policy;
          rows = [
            { id, group, name, revision, rule },
            ...rows.filter((p) => p.id !== id || p.revision !== revision),
          ].slice(0, Math.max(1, config.maxVersions ?? 50));
          const max = config.maxBytes ?? 2000000;
          while (rows.length && new Blob([JSON.stringify(rows)]).size > max)
            rows.pop();
          if (!rows.length) {
            reject(new Error("Revision exceeds byte limit"));
            tx.abort();
            return;
          }
          store.put(rows, "catalog");
        }
      };
    };
  });
}
export function historyPlugin(options: HistoryOptions): DevtoolsPlugin {
  return {
    id: "usex.history",
    setup({ onRun, notify, recorder }) {
      const latest = new Map<string, string>();
      onRun((r) => {
        if (typeof indexedDB === "undefined" || latest.get(r.id) === r.revision)
          return;
        latest.set(r.id, r.revision);
        void historyStore("save", r, options)
          .then(() => recorder.audit("Saved revision"))
          .catch(() => {
            latest.delete(r.id);
            notify("Local history unavailable");
          });
      });
    },
  };
}
