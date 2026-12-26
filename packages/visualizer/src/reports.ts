import type { RuleType, ExecutionTrace } from "@usex/rule-engine";
import { createRuleGraph } from "./graph";
export function shouldPause(
  path: string,
  continuing: boolean,
  breakpoints: ReadonlySet<string>,
) {
  return !continuing || breakpoints.has(path);
}
export function replayFrame(trace: ExecutionTrace, index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= trace.steps.length)
    throw new RangeError("Invalid frame");
  return {
    step: trace.steps[index],
    result: index === trace.steps.length - 1 ? trace.result : undefined,
  };
}
export type Highlights = Map<
  string,
  { label: string; tone: "hot" | "warm" | "cool" | "neutral" }
>;
export function heatmap(trace: ExecutionTrace): Highlights {
  const leaves = trace.steps.filter((step) => step.kind === "constraint");
  const max = leaves.reduce((peak, step) => Math.max(peak, step.durationMs), 0);
  const map: Highlights = new Map();
  for (const step of leaves) {
    const ratio = max ? step.durationMs / max : 0;
    map.set(step.path, {
      label: `${step.durationMs.toFixed(2)} ms`,
      tone: ratio >= 0.75 ? "hot" : ratio >= 0.35 ? "warm" : "cool",
    });
  }
  return map;
}

export function coverageMap(
  rule: RuleType,
  traces: readonly ExecutionTrace[],
): Highlights {
  const outcomes = new Map<string, Set<boolean>>();
  for (const trace of traces)
    for (const step of trace.steps) {
      const seen = outcomes.get(step.path) ?? new Set();
      seen.add(step.isPassed);
      outcomes.set(step.path, seen);
    }
  const map: Highlights = new Map();
  for (const node of createRuleGraph(rule).nodes) {
    if (!["constraint", "condition"].includes(node.data.kind)) continue;
    const seen = outcomes.get(node.id);
    map.set(
      node.id,
      !seen
        ? { label: "Unvisited", tone: "hot" }
        : seen.size === 2
          ? { label: "Both outcomes", tone: "cool" }
          : {
              label: seen.has(true) ? "True only" : "False only",
              tone: "warm",
            },
    );
  }
  return map;
}
export function compareGraphs(before: RuleType, after: RuleType) {
  const index = (rule: RuleType) =>
    new Map(
      createRuleGraph(rule).nodes.map((node) => [
        node.id,
        JSON.stringify(node.data.source),
      ]),
    );
  const old = index(before);
  const next = index(after);
  const left: Highlights = new Map();
  const right: Highlights = new Map();
  for (const [path, value] of old) {
    if (!next.has(path)) left.set(path, { tone: "hot", label: "Removed" });
    else if (next.get(path) !== value) {
      left.set(path, { tone: "warm", label: "Changed" });
      right.set(path, { tone: "warm", label: "Changed" });
    }
  }
  for (const path of next.keys())
    if (!old.has(path)) right.set(path, { tone: "cool", label: "Added" });
  return { left, right };
}
function label(node: ReturnType<typeof createRuleGraph>["nodes"][number]) {
  return [node.data.title, node.data.subtitle]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 100);
}
export function exportSvg(rule: RuleType) {
  const { nodes } = createRuleGraph(rule);
  const rows = new Map(nodes.map((node, i) => [node.id, i]));
  const x = (id: string) => 20 + (id.split(/[.[]/).length - 1) * 28;
  const y = (id: string) => 32 + rows.get(id)! * 52;
  const edges = nodes.flatMap((node) =>
    node.data.children.map(
      (child) =>
        `<path d="M${x(node.id) + 12} ${y(node.id)} V${y(child)} H${x(child)}" stroke="#7993a2" fill="none"/>`,
    ),
  );
  const cards = nodes.map((node) => {
    const title = label(node)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll(/\p{Cc}/gu, " ");
    return `<g transform="translate(${x(node.id)} ${y(node.id)})"><rect y="-19" width="1000" height="38" rx="6" fill="#16354b"/><text x="12" y="5" font-family="monospace" font-size="14" fill="white">${title}</text></g>`;
  });
  const width = nodes.reduce(
    (max, node) => Math.max(max, x(node.id) + 1020),
    0,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${nodes.length * 52 + 12}">${edges.join("")}${cards.join("")}</svg>`;
}
export async function exportPng(rule: RuleType): Promise<Blob> {
  const svg = exportSvg(rule);
  if (typeof document === "undefined")
    throw new Error("PNG export requires a browser");
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 8192 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.floor(image.width * scale));
    canvas.height = Math.max(1, Math.floor(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("PNG encoding failed")),
        "image/png",
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function exportPdf(rule: RuleType): Promise<Uint8Array> {
  const png = await exportPng(rule);
  const { PDFDocument, PageSizes } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const image = await pdf.embedPng(await png.arrayBuffer());
  const [width, height] = PageSizes.A4;
  const scaled = image.scale((width - 48) / image.width);
  for (let offset = 0; offset < scaled.height; offset += height) {
    const page = pdf.addPage(PageSizes.A4);
    page.drawImage(image, {
      x: 24,
      y: height - scaled.height + offset,
      ...scaled,
    });
  }
  return pdf.save();
}
export function exportMermaid(rule: RuleType) {
  const { nodes, edges } = createRuleGraph(rule);
  const ids = new Map(nodes.map((n, i) => [n.id, `n${i}`]));
  const lines = nodes.map((node) => {
    const safe = Array.from(label(node), (c) =>
      /[\p{L}\p{N} ]/u.test(c) ? c : `#${c.codePointAt(0)};`,
    ).join("");
    return `  ${ids.get(node.id)}["${safe}"]`;
  });
  return [
    "flowchart TD",
    ...lines,
    ...edges.map(
      (edge) => `  ${ids.get(edge.source)} --> ${ids.get(edge.target)}`,
    ),
  ].join("\n");
}
export function dependencies(rules: Readonly<Record<string, RuleType>>) {
  const graph = new Map<string, Set<string>>();
  for (const [name, rule] of Object.entries(rules)) {
    for (const { data } of createRuleGraph(rule).nodes) {
      if (data.kind !== "constraint") continue;
      const { field, value } = data.source as { field: string; value: unknown };
      const references = (Array.isArray(value) ? value : [value]).filter(
        (v): v is string => typeof v === "string" && v.startsWith("$."),
      );
      for (const path of [field, ...references]) {
        const consumers = graph.get(path) ?? new Set();
        consumers.add(name);
        graph.set(path, consumers);
      }
    }
  }
  return graph;
}
export function executionStats(traces: readonly ExecutionTrace[]): Highlights {
  const totals = new Map<
    string,
    { count: number; passed: number; duration: number }
  >();
  for (const trace of traces)
    for (const step of trace.steps) {
      if (step.kind === "default") continue;
      const row = totals.get(step.path) ?? { count: 0, passed: 0, duration: 0 };
      row.count++;
      row.passed += Number(step.isPassed);
      row.duration += step.durationMs;
      totals.set(step.path, row);
    }
  const highlights: Highlights = new Map();
  for (const [path, { count, passed, duration }] of totals) {
    highlights.set(path, {
      tone: "neutral",
      label: `${passed} passed · ${count - passed} failed · ${(duration / count).toFixed(2)} ms avg`,
    });
  }
  return highlights;
}
