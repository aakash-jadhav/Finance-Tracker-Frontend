/** Component tests for `TransactionsPanel` (mocked API and table behavior). */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AllProviders } from "../../test/utils";
import TransactionsPanel from "./TransactionsPanel";
import type { Transaction } from "./types";

const { listTransactions } = vi.hoisted(() => ({
  listTransactions: vi.fn().mockResolvedValue({
    items: [] as Transaction[],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
  })
}));

vi.mock("./transactionsApi", () => ({
  listTransactions,
  createTransaction: vi.fn().mockResolvedValue({}),
  updateTransaction: vi.fn().mockResolvedValue({}),
  deleteTransaction: vi.fn().mockResolvedValue(undefined)
}));

describe("TransactionsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listTransactions.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
    });
  });

  it("renders empty state", async () => {
    render(
      <AllProviders>
        <TransactionsPanel sessionKey="test-session" />
      </AllProviders>
    );

    expect(await screen.findByText("No transactions yet.")).toBeInTheDocument();
  });

  it("renders table rows with formatted amount", async () => {
    listTransactions.mockResolvedValue({
      items: [
        {
          _id: "t1",
          amount: 99.5,
          type: "expense",
          category: "Groceries",
          description: "Lunch special",
          date: "2026-05-06T12:00:00.000Z"
        }
      ],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 }
    });

    render(
      <AllProviders>
        <TransactionsPanel sessionKey="test-session" />
      </AllProviders>
    );

    expect(await screen.findByText("₹99.50")).toBeInTheDocument();
    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(screen.getByText("Lunch special")).toBeInTheDocument();
  });

  it("accepts category input on add form", async () => {
    render(
      <AllProviders>
        <TransactionsPanel sessionKey="test-session" />
      </AllProviders>
    );

    await screen.findByText("No transactions yet.");

    const input = screen.getByRole("combobox", { name: "Category" });
    await userEvent.type(input, "Food");
    expect(input).toHaveValue("Food");
  });

  it("requests listTransactions with search after debounce when user searches", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(
      <AllProviders>
        <TransactionsPanel sessionKey="test-session" />
      </AllProviders>
    );

    await screen.findByText("No transactions yet.");

    const searchInput = screen.getByPlaceholderText("Search");
    await userEvent.type(searchInput, "coffee");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    await waitFor(() => {
      expect(listTransactions).toHaveBeenCalledWith(
        expect.objectContaining({ search: "coffee" })
      );
    });

    vi.useRealTimers();
  });
});
