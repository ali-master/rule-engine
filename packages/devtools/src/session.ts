import { z } from "zod";
import { RuleEngine } from "@usex/rule-engine";
import type { RuleType } from "@usex/rule-engine";
import type { Run, Recorder } from "./runtime";
const str = z.string();
const ms = z.number().nonnegative();
const natural = z.int().nonnegative();
const fields = z.record(str, z.unknown());
const schema = z.object({
  version: z.literal(1),
  runs: z
    .array(
      z
        .object({
          key: str,
          notes: z.record(str, str.max(2000)).optional(),
          overridden: z.boolean().optional(),
          application: z.unknown().optional(),
          correlationId: z
            .string()
            .regex(/^[\w.:-]{1,128}$/)
            .optional(),
          id: str.min(1),
          revision: str,
          name: str,
          group: str,
          rule: z.custom<RuleType>(
            (v) =>
              !!v &&
              typeof v === "object" &&
              !Array.isArray(v) &&
              Object.hasOwn(v, "conditions"),
          ),
          at: ms.max(8640000000000000),
          mode: z.enum([
            "evaluate",
            "compiled",
            "truth",
            "matches",
            "trace",
            "incremental",
            "capture",
          ]),
          environment: str,
          instance: natural,
          duration: ms,
          mutationMs: ms,
          mutationOffset: ms.optional(),
          cache: z.enum(["off", "hit", "miss"]),
          facts: z.array(
            z.object({
              name: str,
              offset: ms.optional(),
              index: natural,
              durationMs: ms,
            }),
          ),
          batch: z
            .object({ id: natural, index: natural, size: natural })
            .optional(),
          trace: z.object({
            result: z.object({
              isPassed: z.boolean(),
              value: z.unknown().optional(),
              message: str.optional(),
            }),
            steps: z.array(
              z.object({
                path: str,
                kind: z.enum(["constraint", "group", "default"]),
                durationMs: ms,
                isPassed: z.boolean(),
                operator: str.optional(),
                field: str.optional(),
                reused: z.boolean().optional(),
                actual: z.unknown().optional(),
                expected: z.unknown().optional(),
              }),
            ),
          }),
          input: fields.optional(),
          resolved: fields.optional(),
          error: str.optional(),
          checking: z
            .object({
              field: str,
              path: str,
              operator: str,
              expectedType: str,
              actualType: str.optional(),
            })
            .optional(),
        })
        .refine(
          (row) =>
            (!!row.error && !row.trace.steps.length) ||
            RuleEngine.validate(row.rule).isValid,
        ),
    )
    .max(50000),
});
export const maxBytes = 8 * 1024 * 1024;
export function exportSession(runs: readonly Run[]) {
  const data = JSON.stringify({
    version: 1,
    runs: runs.map(({ source, stack, ...r }) => r),
  });
  if (new Blob([data]).size > maxBytes)
    throw new Error("Session exceeds 8 MiB. Export fewer runs.");
  return data;
}
export function readSession(data: string): Run[] {
  if (data.length > maxBytes || new Blob([data]).size > maxBytes)
    throw new Error("Session exceeds 8 MiB");
  const result = schema.safeParse(JSON.parse(data));
  if (!result.success)
    throw new Error("Invalid session or rule. Expected a version 1 recording.");
  return result.data.runs.map((r) => ({
    ...r,
    trace: {
      ...r.trace,
      result: { ...r.trace.result, value: r.trace.result.value },
    },
  }));
}
export function importSession(recorder: Recorder, data: string) {
  if (recorder.getSnapshot().paused)
    throw new Error("Resume recording to import");
  recorder.append(readSession(data));
}
