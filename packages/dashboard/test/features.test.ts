import { RuleDashboard } from "../src";
import { vi, it, expect } from "vitest";
import { createElement } from "react";
import { waitFor, render, fireEvent } from "@testing-library/react";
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
