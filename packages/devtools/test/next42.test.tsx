import { it, expect } from "vitest";
import { run } from "./fixture";
import { aggregate } from "../src/studio/Analytics";
it("reads Persian digits and time filters", () =>
  expect(
    aggregate(
      [run, { ...run, duration: 14 }],
      "۲ اجرای اخیر بیشتر از ۱۰ میلی‌ثانیه",
    ),
  ).toMatchObject([{ calls: 1, totalMs: 14 }]));
