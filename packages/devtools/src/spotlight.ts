import type { Command } from "./plugins";
export const recent = new WeakMap<object, string[]>();
export function rank(commands: Command[], query: string, history: string[]) {
  const q = query.trim().toLowerCase();
  function score(c: Command) {
    const title = c.title.toLowerCase();
    const index = history.indexOf(c.title);
    if (!q) return index < 0 ? 100 : index;
    if (title.startsWith(q)) return 0;
    if (title.includes(q)) return 1;
    let n = 0;
    for (const char of title) if (char === q[n]) n++;
    return n === q.length ? 2 : Infinity;
  }
  return commands
    .filter((c) => Number.isFinite(score(c)))
    .sort((a, b) => score(a) - score(b))
    .slice(0, 40);
}
