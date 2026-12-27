import { z } from "zod";
export const payload = z
  .discriminatedUnion("kind", [
    z.object({
      kind: z.literal("review"),
      key: z.string().max(80),
      status: z.enum(["Pending", "Approved", "Changes requested"]),
      total: z.int().nonnegative(),
      passed: z.int().nonnegative(),
    }),
    z.object({
      kind: z.literal("comment"),
      target: z.string().max(2048),
      thread: z.string().max(64),
      text: z.string().max(1000),
      resolved: z.boolean(),
    }),
    z.object({
      kind: z.literal("cursor"),
      view: z.string().max(512),
      at: z.number(),
      client: z.string().max(64),
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
    }),
    z.object({
      kind: z.literal("run"),
      id: z.string().max(120),
      passed: z.boolean(),
      duration: z.number().nonnegative(),
      steps: z.array(z.boolean()).max(200),
    }),
  ])
  .refine(
    (data) =>
      data.kind !== "review" ||
      (data.passed <= data.total &&
        (data.status !== "Approved" ||
          (data.total > 0 && data.total === data.passed))),
    "Invalid review evidence",
  );
export interface Member {
  name: string;
  role: "viewer" | "editor";
}
export interface Packet {
  seq: number;
  by: string;
  data: z.infer<typeof payload>;
}
export function createRoom(
  authorize: (req: Request) => Promise<Member | undefined> | Member | undefined,
) {
  let seq = 0;
  const rows: Packet[] = [];
  return async (req: Request) => {
    const member = await authorize(req);
    const reply = (body: unknown, status = 200) =>
      Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
    if (!member) return reply(null, 403);
    if (req.method === "GET") {
      const after = Number(new URL(req.url).searchParams.get("after"));
      return reply(rows.filter((x) => x.seq > after));
    }
    if (req.method !== "POST" || member.role !== "editor")
      return reply(null, 403);
    const body = await req.text();
    if (body.length > 16384) return reply(null, 413);
    try {
      const data = payload.parse(JSON.parse(body));
      rows.push({ seq: ++seq, by: member.name.slice(0, 64), data });
      if (rows.length > 500) rows.shift();
      return reply({ seq });
    } catch {
      return reply(null, 400);
    }
  };
}
