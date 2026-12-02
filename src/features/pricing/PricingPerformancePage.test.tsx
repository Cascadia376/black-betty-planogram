import { render, screen } from "@testing-library/react";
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
