import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { PricingPerformancePage } from "./PricingPerformancePage";

const loadPricingSnapshot = vi.fn();
vi.mock("../../services/PlatformProvider", () => ({
  usePlatform: () => ({ authEnabled: true, loadPricingSnapshot }),
}));

it("opens the saved edition for a signed-in user without selecting a file", async () => {
  loadPricingSnapshot.mockResolvedValue({
    asOf: "2026-12-01", fingerprint: "0".repeat(64), days: [],
    spec: {
      version: "Test edition", method: "weekday-gp-volume-control-v1", stores: {},
      cohort: [], preStart: "2026-11-02", preEnd: "2026-11-29",
      upload: "test.csv", uploadHash: "test", offerSource: "Fixture",
    },
  });
  render(<MemoryRouter><PricingPerformancePage /></MemoryRouter>);
  expect(await screen.findByText("Test edition")).toBeVisible();
  expect(screen.getByRole("heading", { name: "All changed SKUs · all participating stores" })).toBeVisible();
  expect(document.querySelector('input[type="file"]')?.closest("details")).not.toHaveAttribute("open");
});

it("shows a store's weekday results by default when it lacks a matched control", async () => {
  loadPricingSnapshot.mockResolvedValue({
    asOf: "2026-12-01", fingerprint: "0".repeat(64),
    spec: {
      version: "Coverage fixture", method: "weekday-gp-volume-control-v1", stores: { 1: "Fixture store" },
      preStart: "2026-11-02", preEnd: "2026-11-29", upload: "test.csv", uploadHash: "test", offerSource: "Fixture",
      cohort: [{ store: 1, sku: "1", name: "Test SKU", intended: 9, old: 10, transition: 9,
        new: 9, effective: "2026-12-01", reason: "", control: null }],
    },
    days: [{ store: 1, sku: "1", day: "2026-12-01", complete: true, actual: [2,18,8], historical: [1,10,5],
      model: null, flags: ["Weak or unavailable control"] }],
  });
  render(<MemoryRouter><PricingPerformancePage /></MemoryRouter>);
  await screen.findByText("Coverage fixture");
  expect(screen.getByLabelText("Comparison")).toHaveValue("historical");
  const stores = within(screen.getByRole("heading", { name: "By store" }).closest("section")!);
  expect(stores.getByText("$8.00")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Comparison"), { target: { value: "model" } });
  expect(await stores.findByText("Weekday history only")).toBeVisible();
});
