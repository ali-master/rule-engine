import { it, expect } from "vitest";
import { within, waitFor, fireEvent } from "@testing-library/react";
import { createDevtools } from "../src/mount";
it("mounts one isolated dock, toggles, and releases its listeners", async () => {
  const target = document.createElement("div");
  document.body.append(target);
  const previous = createDevtools({ target });
  const tools = createDevtools({ target });
  try {
    await Promise.all([previous.ready, tools.ready]);
    expect(target.children).toHaveLength(1);
    const root = target.firstElementChild!.shadowRoot!;
    const ui = within(root as unknown as HTMLElement);
    await waitFor(() => expect(root.querySelector("button")).toBeTruthy());
    fireEvent.click(ui.getByLabelText("Open Rule DevTools"));
    await waitFor(() => expect(root.querySelector("section")).toBeTruthy());
    fireEvent.click(ui.getByTitle("Pause"));
    expect(tools.getSnapshot().paused).toBe(true);
  } finally {
    tools.destroy();
    expect(target.children).toHaveLength(0);
    target.remove();
  }
});

it("respects configured tabs, custom shortcuts and restores host layout", async () => {
  const target = document.createElement("div");
  document.body.append(target);
  const tools = createDevtools({
    target,
    tabs: { timeline: false },
    appearance: { theme: "aurora" },
    panel: {
      open: true,
      mode: "push",
      height: "360px",
      defaultTab: "settings",
    },
    shortcuts: { pause: "Alt+D" },
  });
  try {
    await tools.ready;
    const root = target.firstElementChild!.shadowRoot!;
    await waitFor(() =>
      expect(document.body.style.paddingBottom).toBe("360px"),
    );
    expect(root.querySelector("nav")?.textContent).not.toContain("Timeline");
    expect(root.querySelector("h2")?.textContent).toBe("Preferences");
    fireEvent.keyDown(window, { key: "d", altKey: true });
    expect(tools.getSnapshot().paused).toBe(true);
  } finally {
    tools.destroy();
    target.remove();
  }
  expect(document.body.style.paddingBottom).toBe("");
});
