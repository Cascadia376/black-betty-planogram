import { describe, expect, it } from "vitest";
import { rollup, type Day } from "./scorecard";

const row: Day = { complete: true, store: 1, sku: "A", day: "2026-12-01", actual: [3, 30, 12], model: [2, 20, 8], historical: [2, 20, 8], flags: [] };
describe("pricing reconciliation", () => {
  it("sums dollars before percentages and counts one store-day across products", () => {
    const rows = [row, { ...row, sku: "B", actual: [2, 50, 7] } as Day, { ...row, store: 2 }];
    expect(rollup(rows, "model")).toMatchObject({ delta: 7, pct: 7/24, days: 2, perDay: 3.5, pairs: 3 });
    expect(rollup(rows.slice(1,2), "model").delta).toBe(-1);
  });
  it("retains true zero, excludes missing feed from both sides", () => {
    const zero: Day = { ...row, actual: [0,0,0] };
    const missing: Day = { ...row, store: 2, actual: [null,null,null], flags: ["Missing or partial sales feed"] };
    expect(rollup([zero,missing], "historical")).toMatchObject({ delta:-8, days:1, pairs:1 });
    expect(rollup([missing], "model").delta).toBeNull();
  });
  it("keeps observed stockouts and offers out of the control-adjusted estimate", () => {
    for (const flag of ["Stockout", "Flyer or points offer"]) {
      const flagged = { ...row, flags: [flag] };
      expect(rollup([flagged], "model").pairs).toBe(0);
      expect(rollup([flagged], "historical").actual).toEqual(row.actual);
    }
  });
  it("suppresses percentage when expected GP is nonpositive", () => {
    expect(rollup([{ ...row, historical:[1,5,-1] }], "historical").pct).toBeNull();
  });
});
