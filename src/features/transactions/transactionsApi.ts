/**
 * Transaction and dashboard API wrappers using `apiFetch` (authenticated).
 */
import { apiFetch } from "../../lib/apiClient";
import type { Transaction, TransactionFilters } from "./types";

export type TransactionsPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ListTransactionsResult = {
  items: Transaction[];
  pagination: TransactionsPagination;
};

type ListResponseApi = {
  data: { items: Transaction[]; pagination: TransactionsPagination };
};

type DashboardResponse = {
  data: {
    totals: { income: number; expense: number; balance: number };
    chart: { month: string; type: "income" | "expense"; total: number }[];
  };
};

/** Serializes filter object into a query string (skips empty values). */
function buildQuery(filters: TransactionFilters): string {
  const search = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === "") return;
    search.append(key, String(value));
  });
  return search.toString();
}

/** GET paginated transactions with optional filters. */
export async function listTransactions(filters: TransactionFilters): Promise<ListTransactionsResult> {
  const qs = buildQuery(filters);
  const result = await apiFetch<ListResponseApi>(`/api/v1/transactions?${qs}`);
  return { items: result.data.items, pagination: result.data.pagination };
}

const TRANSACTION_PAGE_SIZE = 100;

/** Fetches all matching transactions by paging until the last page (API max limit is 100). */
export async function listAllTransactions(
  filters: Omit<TransactionFilters, "page" | "limit" | "search">
): Promise<Transaction[]> {
  const all: Transaction[] = [];
  let page = 1;
  while (true) {
    const { items } = await listTransactions({ ...filters, page, limit: TRANSACTION_PAGE_SIZE });
    all.push(...items);
    if (items.length < TRANSACTION_PAGE_SIZE) break;
    page += 1;
  }
  return all;
}

/** POST a new transaction. */
export async function createTransaction(payload: Omit<Transaction, "_id">): Promise<Transaction> {
  const result = await apiFetch<{ data: Transaction }>("/api/v1/transactions", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  return result.data;
}

/** PATCH fields on an existing transaction. */
export async function updateTransaction(id: string, payload: Partial<Omit<Transaction, "_id">>): Promise<Transaction> {
  const result = await apiFetch<{ data: Transaction }>(`/api/v1/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
  return result.data;
}

/** DELETE by id. */
export async function deleteTransaction(id: string): Promise<void> {
  await apiFetch(`/api/v1/transactions/${id}`, { method: "DELETE" });
}

/** GET dashboard summary for charts and summary cards. */
export async function fetchDashboard() {
  const result = await apiFetch<DashboardResponse>("/api/v1/dashboard/summary");
  return result.data;
}
