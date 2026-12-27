import type { StudioProps } from "./ui";
import { useState } from "react";
import { Job } from "./ui";
import { z } from "zod";
const profile = z.object({
  nodes: z.array(
    z.object({
      id: z.number(),
      callFrame: z.object({ functionName: z.string() }),
      children: z.array(z.number()).optional(),
    }),
  ),
  samples: z.array(z.number()),
  timeDeltas: z.array(z.number().nonnegative()),
});
export function cpu(raw: string, name: string) {
  const p = profile.parse(JSON.parse(raw));
  if (!name || p.samples.length !== p.timeDeltas.length)
    throw new Error("Supply a frame and aligned sample times");
  const nodes = new Map(p.nodes.map((n) => [n.id, n]));
  const under = new Set<number>();
  const totals = new Map<string, number>();
  const queue = p.nodes
    .filter((n) => n.callFrame.functionName === name)
    .map((n) => n.id);
  while (queue.length) {
    const id = queue.pop()!;
    if (under.has(id)) continue;
    under.add(id);
    for (const child of nodes.get(id)?.children ?? []) queue.push(child);
  }
  p.samples.forEach((id, i) => {
    const label = nodes.get(id)?.callFrame.functionName;
    if (under.has(id) && label)
      totals.set(label, (totals.get(label) ?? 0) + p.timeDeltas[i] / 1000);
  });
  return [...totals]
    .map(([frame, ms]) => ({ frame, ms }))
    .sort((a, b) => b.ms - a.ms);
}
export default function Sampling({ policy }: StudioProps) {
  const [name, setName] = useState(policy?.id ?? "");
  const [raw, setRaw] = useState("");
  return (
    <>
      <input
        aria-label="Wrapper function"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <textarea
        placeholder="CPU profile"
        aria-label="CPU profile"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <Job label="Attribute samples" run={() => cpu(raw, name)} />
    </>
  );
}
