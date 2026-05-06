/** Component tests for `DashboardPanel` with mocked chart and API modules. */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AllProviders } from "../../test/utils";
import DashboardPanel from "./DashboardPanel";

vi.mock("@mantine/charts", () => ({
  BarChart: () => <div data-testid="mock-bar-chart" />,
  DonutChart: () => <div data-testid="mock-donut-chart" />
}));

vi.mock("../transactions/transactionsApi", () => ({
  fetchDashboard: vi.fn(),
  listAllTransactions: vi.fn()
}));

import { fetchDashboard, listAllTransactions } from "../transactions/transactionsApi";

describe("DashboardPanel", () => {
  it("renders summary cards with rupee totals and chart section titles", async () => {
    vi.mocked(fetchDashboard).mockResolvedValue({
      totals: { income: 30_000, expense: 40_750, balance: -10_750 },
      chart: [
        { month: "2026-05", type: "income", total: 30_000 },
        { month: "2026-05", type: "expense", total: 40_750 }
      ]
    });
    vi.mocked(listAllTransactions).mockResolvedValue([
      { _id: "1", amount: 100, type: "expense", category: "Food", date: "2026-05-01T00:00:00.000Z" }
    ]);

    render(
      <AllProviders>
        <DashboardPanel sessionKey="test-session" />
      </AllProviders>
    );

    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(await screen.findByText("Income")).toBeInTheDocument();
    expect(screen.getByText("Expense")).toBeInTheDocument();
    expect(screen.getByText("Balance")).toBeInTheDocument();
    expect(screen.getByText("₹30000.00")).toBeInTheDocument();
    expect(screen.getByText("₹40750.00")).toBeInTheDocument();
    expect(screen.getByText("₹-10750.00")).toBeInTheDocument();
    expect(screen.getByText("Monthly income vs expense")).toBeInTheDocument();
    expect(screen.getByText("Expenses by category")).toBeInTheDocument();
  });
});
