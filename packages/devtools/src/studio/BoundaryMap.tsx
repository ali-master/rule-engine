import type { StudioProps } from "./ui";
import type { RuleType, CriteriaObject } from "@usex/rule-engine";
import { sample } from "@usex/rule-engine-testing/browser";
import { simulate } from "../Playground";
import { json } from "../model";
import { useState } from "react";
import { Job } from "./ui";
export async function grid(
  rule: RuleType,
  input: CriteriaObject,
  x: string,
  y: string,
  maxX: number,
  maxY: number,
  size = 21,
) {
  if (!x || !y || x === y || ![maxX, maxY].every(Number.isFinite))
    throw new Error("Choose distinct axes and finite endpoints");
  const cells = [];
  for (let j = size - 1; j >= 0; j--)
    for (let i = 0; i < size; i++) {
      const a = (i * maxX) / (size - 1);
      const b = (j * maxY) / (size - 1);
      const row = sample(sample(input, x, a), y, b);
      cells.push({
        a,
        b,
        result: (await simulate(json(rule), json(row))).result,
      });
    }
  return cells;
}
export default function BoundaryMap({ policy, run }: StudioProps) {
  const [x, setX] = useState("total");
  const [y, setY] = useState("age");
  const [mx, setMx] = useState(200);
  const [my, setMy] = useState(100);
  const [cells, setCells] = useState<Awaited<ReturnType<typeof grid>>>([]);
  return policy ? (
    <>
      <div className="tools">
        <input
          aria-label="X path"
          value={x}
          onChange={(e) => setX(e.target.value)}
        />
        <input
          aria-label="X maximum"
          type="number"
          value={mx}
          onChange={(e) => setMx(+e.target.value)}
        />
        <input
          aria-label="Y path"
          value={y}
          onChange={(e) => setY(e.target.value)}
        />
        <input
          aria-label="Y maximum"
          type="number"
          value={my}
          onChange={(e) => setMy(+e.target.value)}
        />
      </div>
      <Job
        label="Map 441 points"
        run={async () => {
          setCells(await grid(policy.rule, run?.input ?? {}, x, y, mx, my));
          return `${x} → ${mx} · ${y} ↑ ${my}`;
        }}
      />
      <div
        className="scene"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(21,1fr)",
          gap: 2,
          maxWidth: 440,
        }}
      >
        {cells.map(({ a, b, result }, i) => (
          <button
            key={i}
            style={{
              padding: 0,
              aspectRatio: "1",
              borderRadius: 3,
              background: result.isPassed ? "#36c995" : "#ffc16d",
            }}
            title={`${a} / ${b} · ${json(result)}`}
            aria-label={`${a} / ${b} · ${json(result)}`}
          />
        ))}
      </div>
    </>
  ) : (
    <p>Select a rule</p>
  );
}
