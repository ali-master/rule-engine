import type { StudioProps } from "./ui";
import { Code } from "../Explorer";
import { simulate } from "../Playground";
import { json } from "../model";
import { useState } from "react";
import { Operators } from "@usex/rule-engine";
export function lesson(total: number) {
  return simulate(
    json({
      conditions: {
        and: [
          {
            field: "total",
            operator: Operators.GreaterThanOrEquals,
            value: 100,
          },
        ],
        result: { value: "Free" },
      },
    }),
    json({ total }),
  );
}
export default function Guide(_props: StudioProps) {
  const [price, setPrice] = useState(75);
  const [first, setFirst] = useState(false);
  const [trace, setTrace] = useState<Awaited<ReturnType<typeof lesson>>>();
  const step = !first ? 1 : price < 100 ? 2 : trace?.result.isPassed ? 4 : 3;
  return (
    <div className="scene">
      <small>Checkout · {step} / 4</small>
      <h3>
        {
          [
            "",
            "Evaluate a $75 cart",
            "Move total to $100 or more",
            "Evaluate the new amount",
            "You reached free shipping",
          ][step]
        }
      </h3>
      <div className="barline" style={{ width: `${step * 25}%` }} />
      <div className="tracks">
        <label style={{ color: step === 2 ? "var(--accent)" : "" }}>
          Total · {price}
          <input
            type="range"
            disabled={!first}
            value={price}
            max={200}
            onChange={(e) => {
              setPrice(+e.target.value);
              setTrace(undefined);
            }}
          />
        </label>
        <button
          className={step === 1 || step === 3 ? "primary" : ""}
          onClick={async () => {
            setTrace(await lesson(price));
            setFirst(true);
          }}
        >
          Evaluate
        </button>
        <button
          onClick={() => {
            setFirst(false);
            setPrice(75);
            setTrace(undefined);
          }}
        >
          Reset
        </button>
      </div>
      {trace && (
        <>
          <div className="beam">
            <code>{price}</code>
            <strong>≥ 100</strong>
            <code>{trace.result.isPassed ? "Free" : "Fallback"}</code>
          </div>
          <Code title="Explore the trace" value={trace} />
        </>
      )}
    </div>
  );
}
