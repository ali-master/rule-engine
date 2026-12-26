import type { Run, Recorder } from "./runtime";
export interface Frame {
  run: Run;
  index: number;
  speed: number;
  point: string;
  when: string;
  graph: boolean;
}
export const snapshots = new WeakMap<Recorder, Frame[]>();
export function saveSnapshot(recorder: Recorder, item: Frame) {
  snapshots.set(recorder, [
    structuredClone(item),
    ...(snapshots.get(recorder) ?? []).slice(0, 19),
  ]);
}
