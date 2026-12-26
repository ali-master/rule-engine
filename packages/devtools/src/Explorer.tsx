import { Ribbon } from "./Signals";
import { useState } from "react";
import {
  Workflow,
  Star,
  Search,
  Pin,
  ExternalLink,
  Copy,
  Code2,
  Check,
} from "lucide-react";
import { explain } from "@usex/rule-engine";
import type { Snapshot, Run, Policy } from "./runtime";
import { milliseconds, json } from "./model";

export function Code({
  value,
  title = "JSON",
}: {
  value: unknown;
  title?: string;
}) {
  const text = typeof value === "string" ? value : json(value);
  const [copied, setCopied] = useState("");
  return (
    <details className="code">
      <summary>
        <Code2 />
        {title}
      </summary>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied("Copied");
          } catch {
            setCopied("Select text to copy");
          }
        }}
        onBlur={() => setCopied("")}
      >
        {copied ? <Check /> : <Copy />}
        {copied || "Copy"}
      </button>
      <pre>{text}</pre>
    </details>
  );
}
export function Outcome({ run }: { run: Run }) {
  return (
    <span
      className={run.error ? "bad" : run.trace.result.isPassed ? "ok" : "warn"}
    >
      {run.overridden ? "Override · " : ""}
      {run.error ? "Error" : run.trace.result.isPassed ? "Matched" : "Fallback"}
    </span>
  );
}
export function groups(
  { policies, runs }: Snapshot,
  query: string,
  pinned: string[],
  favorites: string[],
) {
  const counts = new Map<string, number>();
  for (const run of runs) counts.set(run.id, 1 + (counts.get(run.id) ?? 0));
  const result = new Map<string, Policy[]>();
  for (const p of policies) {
    if (
      ![p.name, p.group, p.id, p.revision].some((v) =>
        v.toLowerCase().includes(query.toLowerCase()),
      )
    )
      continue;
    const key = pinned.includes(p.id)
      ? "Pinned"
      : favorites.includes(p.id)
        ? "Favorites"
        : p.group;
    if (!result.has(key)) result.set(key, []);
    result.get(key)!.push(p);
  }
  const rank = (name: string) =>
    name === "Pinned" ? 0 : name === "Favorites" ? 1 : 2;
  return { counts, list: [...result].sort(([a], [b]) => rank(a) - rank(b)) };
}
export function Explorer({
  state,
  current,
  choose,
  pins,
  stars,
  setPins,
  setStars,
}: {
  state: Snapshot;
  current?: Policy;
  pins: string[];
  stars: string[];
  setPins: (pins: string[]) => void;
  setStars: (stars: string[]) => void;
  choose: (id: string) => void;
}) {
  const [search, setSearch] = useState("");

  const { counts, list } = groups(state, search, pins, stars);
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  return (
    <aside>
      <label className="search">
        <Search />
        <input
          placeholder="Find a rule…"
          aria-label="Find a rule"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {!list.length && <p>No rules found</p>}
      {list.map(([name, items]) => (
        <details open key={name}>
          <summary>
            {name} · {items.length}
          </summary>
          {items.map((p) => (
            <div key={p.id} className="policy-line">
              <button
                className="policy"
                aria-pressed={p.id === current?.id}
                onClick={() => choose(p.id)}
              >
                <Workflow />
                <span>{p.name}</span>
                <b>{counts.get(p.id) ?? 0}</b>
              </button>
              <button
                title={`Pin ${p.name}`}
                aria-pressed={pins.includes(p.id)}
                onClick={() => setPins(toggle(pins, p.id))}
              >
                <Pin />
              </button>
              <button
                title={`Favorite ${p.name}`}
                aria-pressed={stars.includes(p.id)}
                onClick={() => setStars(toggle(stars, p.id))}
              >
                <Star />
              </button>
            </div>
          ))}
        </details>
      ))}
    </aside>
  );
}
export function Details({
  policy,
  run,
  openEditor,
}: {
  policy: Policy;
  run?: Run;
  openEditor?: (source: string) => void;
}) {
  return (
    <>
      <h2>
        {policy.name}{" "}
        <small>
          {policy.group} · {policy.revision}
        </small>
      </h2>
      {run ? (
        <>
          <div className="tools">
            <Outcome run={run} />
            <code>{milliseconds(run.duration)} ms</code>
            <small>
              {run.environment} · Engine {run.instance} · {run.mode} · Cache{" "}
              {run.cache}
              {run.batch && ` · Batch ${run.batch.index + 1}/${run.batch.size}`}
            </small>
          </div>
          {run.error && (
            <section className="card">
              <strong className="bad">{run.error}</strong>
              <p>
                {run.checking
                  ? `${run.checking.field} · ${run.checking.operator} · ${
                      run.checking.path
                    }`
                  : "Check the policy structure and input."}
              </p>
              {run.checking && (
                <p>
                  Operand type {run.checking.expectedType} · Received{" "}
                  {run.checking.actualType ?? "unresolved"}. Verify the provider
                  and operator registration.
                </p>
              )}
            </section>
          )}
          {run.source && (
            <div className="tools">
              <small>{run.source}</small>
              {openEditor && (
                <button onClick={() => openEditor(run.source!)}>
                  <ExternalLink />
                  Open in editor
                </button>
              )}
            </div>
          )}
          {run.notes?.$ && <blockquote>{run.notes.$}</blockquote>}
          <Ribbon steps={run.trace.steps} />
          <div className="checks">
            {run.trace.steps.map((s) => (
              <details key={s.path}>
                <summary>
                  <span className={s.isPassed ? "ok" : "warn"}>
                    {s.isPassed ? "✓" : "×"}
                  </span>
                  {s.field ?? s.kind} <small>{s.operator}</small>
                  <code>{milliseconds(s.durationMs)} ms</code>
                </summary>
                {run.notes?.[s.path] && (
                  <blockquote>{run.notes[s.path]}</blockquote>
                )}
                <pre>{json(s)}</pre>
              </details>
            ))}
          </div>
          {run.trace.steps.length > 0 && (
            <Code title="Why this decision?" value={explain(run.trace)} />
          )}
          <Code
            title="Data flow"
            value={{
              input: run.input,
              afterMutations: run.resolved,
              facts: run.facts,
              output: run.trace.result,
            }}
          />
          {run.stack && <Code value={run.stack} title="Call stack" />}
        </>
      ) : (
        <p>Registered · No execution recorded for this revision</p>
      )}
      <Code value={policy.rule} title="Rule JSON" />
      <Code
        value={`const rule = ${json(policy.rule)} as const`}
        title="TypeScript"
      />
    </>
  );
}
