import "@fontsource-variable/inter/index.css";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  Truck,
  TicketPercent,
  ShieldCheck,
  RotateCcw,
  MapPin,
  Globe2,
  Check,
  Boxes,
  ArrowUpRight,
  ArrowDown,
} from "lucide-react";
import { quoteOrder, policies } from "./examples/checkout";
import { createDevtools, bindRule } from "./src/mount";
import "./demo.css";

const money = (n: number) => `$${n.toFixed(2)}`;
const initial = { total: 128, member: true, local: true };
function Store() {
  const [order, setOrder] = useState(initial);
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof quoteOrder>>>();
  const { total, member, local } = order;
  useEffect(() => {
    let current = true;
    void quoteOrder(order).then((value) => {
      if (current) setQuote(value);
    });
    return () => {
      current = false;
    };
  }, [order]);
  const { shipping = 0, discount = 0, protectedParcel } = quote ?? {};
  return (
    <div className="store">
      <header>
        <b>
          <Boxes />
          Parcel
        </b>
        <span>Checkout simulator</span>
        <a href="?view=inspector">
          Open inspector <ArrowUpRight />
        </a>
      </header>
      <main>
        <div className="intro">
          <small>
            <i />
            Live demo
          </small>
          <h1>Experiment with checkout rules.</h1>
          <p>Change an order and follow each decision in Rule DevTools.</p>
        </div>
        <div className="pair">
          <section className="order">
            <div className="line">
              <h2>Order details</h2>
              <button
                className="reset"
                onClick={() => setOrder({ ...initial })}
              >
                <RotateCcw /> Reset
              </button>
            </div>
            <label className="line" htmlFor="total">
              Cart value<strong>{money(total)}</strong>
            </label>
            <input
              id="total"
              type="range"
              min="10"
              max="300"
              step="1"
              value={total}
              onChange={(e) =>
                setOrder({ ...order, total: Number(e.target.value) })
              }
              style={{
                background: `linear-gradient(to right,#7256ef ${
                  (total - 10) / 2.9
                }%, #ebe9f4 0)`,
              }}
            />
            <fieldset>
              <legend>Destination</legend>
              <div className="choices">
                {[true, false].map((choice, i) => (
                  <label key={i}>
                    <input
                      type="radio"
                      name="destination"
                      checked={local === choice}
                      onChange={() => setOrder({ ...order, local: choice })}
                    />
                    <span>
                      {choice ? <MapPin /> : <Globe2 />}
                      {choice ? "Domestic" : "International"}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="line membership">
              <span>
                Plus membership
                <small>Unlock 15% off orders of $75 or more</small>
              </span>
              <input
                type="checkbox"
                checked={member}
                onChange={() => setOrder({ ...order, member: !member })}
              />
              <span className="switch">
                <Check />
              </span>
            </label>
          </section>
          <section className="receipt">
            <div className="hero">
              <div>
                <small>ORDER TOTAL</small>
                <output aria-live="polite">
                  {money(total * (1 - discount) + shipping)}
                </output>
              </div>
              <Parcel />
            </div>
            <div className="results">
              {[
                shipping ? money(shipping) : "Free",
                discount ? `−${money(discount * total)}` : "None",
                protectedParcel ? "Included" : "Standard",
              ].map((value, i) => {
                const Icon = [Truck, TicketPercent, ShieldCheck][i];
                return (
                  <div key={i} className="line" {...bindRule(policies[i].id)}>
                    <Icon />
                    {["Shipping", "Member discount", "Protection"][i]}
                    <b
                      className={
                        (!shipping && i === 0) ||
                        (discount && i === 1) ||
                        (protectedParcel && i === 2)
                          ? "good"
                          : ""
                      }
                    >
                      {value}
                    </b>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
        <div className="hint">
          <ArrowDown /> Open the dock below to inspect live rules{" "}
          <kbd>Alt R</kbd>
        </div>
      </main>
    </div>
  );
}
function Parcel() {
  return (
    <svg className="box-art" viewBox="0 0 202 142" aria-hidden="true">
      <ellipse cx="106" cy="122" rx="72" ry="12" fill="#34168b" opacity=".27" />
      <g transform="translate(9 -1) rotate(-8 94 82)">
        <path fill="#ffc185" d="M37 39 104 15 163 43 94 68Z" />
        <path fill="#ff9562" d="m37 39 57 29v65L37 101Z" />
        <path fill="#e36b48" d="M94 68 163 43v61l-69 29Z" />
        <path fill="#ffe5bf" d="m58 31 16-6 59 29-16 6Z" />
        <path fill="#ffb88a" d="m117 60 16-6v22l-5-2-4 5-7 2Z" />
        <path fill="#fff3db" d="m47 59 34 17v24L47 82Z" />
        <path
          stroke="#522842"
          strokeWidth="2"
          d="m53 68 19 10m-19-4 11 6m72 20V89m-4 6 4-6 4 3m6 4V85m-4 6 4-6 4 3"
        />
      </g>
      <path
        fill="#fff"
        d="M29 13q0 12 11 12-11 0-11 12 0-12-11-12 11 0 11-12m148 58q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9"
      />
    </svg>
  );
}
const params = new URLSearchParams(location.search);
if (params.get("view") === "inspector") void import("./inspector");
else {
  const tools = createDevtools({
    environment: "checkout",
    dock: { variant: "dynamic-island" },
    appearance: { theme: "midnight" },
    panel: { open: params.has("panel"), rememberLayout: true },
    recording: { captureInputs: true, captureOutputs: true },
  });
  for (const policy of policies)
    tools.register(policy.rule, {
      ...policy,
      group: "Checkout",
      source: "examples/checkout.ts",
    });
  const root = createRoot(document.getElementById("root")!);
  root.render(<Store />);
  if (import.meta.hot)
    import.meta.hot.dispose(() => {
      root.unmount();
      tools.destroy();
    });
}
