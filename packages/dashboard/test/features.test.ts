import { RuleDashboard, ObservabilityDashboard, monitor } from "../src";
import { vi, it, expect } from "vitest";
import { createElement } from "react";
import { waitFor, render, fireEvent, act } from "@testing-library/react";

it("filters revisions and sends the expected head on rollback", async () => {
  const rollback = vi.fn(async () => {});
  const advance = vi.fn(async () => {
    throw new Error("conflict");
  });
  const view = render(
    createElement(RuleDashboard, {
      rows: [
        { id: "A", version: 2, stage: "draft" },
        { id: "A", version: 1, stage: "published" },
        { id: "B", version: 1, stage: "published" },
      ],
      advance,
      rollback,
    }),
  );
  fireEvent.change(view.getByRole("searchbox"), { target: { value: "A" } });
  expect(view.queryByText("B")).toBeNull();
  fireEvent.click(view.getByText("Restore as new draft"));
  expect(rollback).toHaveBeenCalledWith(
    expect.objectContaining({ version: 1 }),
    2,
  );
  await waitFor(() =>
    expect(
      (view.getByText("Submit for review") as HTMLButtonElement).disabled,
    ).toBe(false),
  );
  fireEvent.click(view.getByText("Submit for review"));
  expect(await view.findByRole("alert")).toBeTruthy();
  view.unmount();
});
it("updates the live dashboard for failures, passes and costs", async () => {
  const source = monitor();
  const view = render(createElement(ObservabilityDashboard, { source }));
  expect(view.getByRole("status").textContent).toContain("Waiting");
  await act(async () => {
    await source.measure("loan", async () => ({ isPassed: true }), 0.2);
    await source.measure("loan", async () => ({ isPassed: false }), 0.1);
    await expect(
      source.measure("loan", async () => {
        throw new Error("down");
      }),
    ).rejects.toThrow("down");
  });
  expect(source.snapshot()[0]).toMatchObject({
    passed: 1,
    failed: 1,
    errors: 1,
    count: 3,
  });
  expect(view.getByText("0.3000")).toBeTruthy();
  expect(view.getByText("33.3%")).toBeTruthy();
  view.unmount();
  await expect(
    source.measure("loan", async () => ({ isPassed: true }), -1),
  ).rejects.toThrow();
});
