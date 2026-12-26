import { useState, useRef, useEffect, Component } from "react";
import type { ReactNode } from "react";
import type { ViewProps, Command } from "./plugins";
export class Boundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <p role="alert">This view could not load. Select another rule or tab.</p>
    ) : (
      this.props.children
    );
  }
}
export function Palette({
  commands,
  close,
  context,
}: {
  commands: Command[];
  close: () => void;
  context: ViewProps;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const filtered = commands
    .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 40);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    ref.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView?.({ block: "nearest" });
  }, [index]);
  async function choose(c: Command) {
    close();
    try {
      await c.execute(context);
    } catch (e) {
      context.notify(String(e));
    }
  }
  return (
    <dialog
      ref={ref}
      className="palette"
      aria-label="Commands"
      onCancel={close}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (
          e.key === "Enter" &&
          filtered[index] &&
          e.target === ref.current?.querySelector("input")
        ) {
          e.preventDefault();
          void choose(filtered[index]);
        }
        if (["ArrowDown", "ArrowUp"].includes(e.key) && filtered.length) {
          e.preventDefault();
          setIndex(
            (index + (e.key === "ArrowDown" ? 1 : -1) + filtered.length) %
              filtered.length,
          );
        }
      }}
    >
      <label className="search">
        <input
          aria-label="Search commands"
          placeholder="Jump to a rule or command…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
        />
      </label>
      {filtered.map((c, i) => (
        <button key={i} aria-pressed={i === index} onClick={() => choose(c)}>
          {c.title}
        </button>
      ))}
      {!filtered.length && <p>No results</p>}
      <button onClick={close}>Dismiss · Esc</button>
    </dialog>
  );
}
