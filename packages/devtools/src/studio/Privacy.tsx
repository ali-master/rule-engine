import type { StudioProps } from "./ui";
export function scan(value: unknown) {
  const masked: string[] = [];
  const review: string[] = [];
  const seen = new WeakSet();
  function visit(v: unknown, path: string, key: string) {
    if (v === "[Redacted]") {
      masked.push(path);
      return;
    }
    if (v == null) return;
    if (
      /password|token|secret|authorization|email|phone|card|api.?key/i.test(
        key,
      ) ||
      (typeof v === "string" &&
        /\S[^\s@]*@\S+\.\S+|bearer\s+\S+|\d{13,19}/i.test(v))
    )
      review.push(path);
    if (typeof v === "object" && !seen.has(v)) {
      seen.add(v);
      for (const [k, x] of Object.entries(v)) visit(x, `${path}.${k}`, k);
    }
  }
  visit(value, "$", "");
  return { masked, review };
}
export function Warning({ value }: { value: unknown }) {
  const { masked, review } = scan(value);
  return (
    <details>
      <summary className={review.length ? "warn" : ""}>
        Privacy · {masked.length} masked · {review.length} to review
      </summary>
      {review.map((x) => (
        <p key={x}>Review {x}</p>
      ))}
      {masked.map((x) => (
        <p key={x}>Masked {x}</p>
      ))}
      <p>Check all literals and free text before sharing.</p>
    </details>
  );
}
export default function Privacy({ run, options }: StudioProps) {
  if (!run) return <p>Select a decision first.</p>;
  const status = (v: unknown, enabled?: boolean) =>
    v !== undefined ? "Present" : enabled ? "Absent" : "Disabled";
  return (
    <>
      <p>
        Input · {status(run.input, options.recording?.captureInputs)} / Output ·{" "}
        {status(run.trace.result.value, options.recording?.captureOutputs)}
      </p>
      <Warning value={run} />
      <p>
        Additional redaction paths ·{" "}
        {options.privacy?.redact?.join(", ") || "None"}
      </p>
    </>
  );
}
