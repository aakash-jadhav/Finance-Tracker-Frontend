/** Unit tests for `buildQuery` / `listTransactions` URL construction. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as apiClient from "../../lib/apiClient";
import { listTransactions } from "./transactionsApi";

vi.mock("../../lib/apiClient", () => ({
  apiFetch: vi.fn()
}));

describe("transactionsApi", () => {
  beforeEach(() => {
    vi.mocked(apiClient.apiFetch).mockResolvedValue({
      data: {
        items: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
      }
    });
  });

  it("listTransactions encodes filters, search, and pagination in the request path", async () => {
    await listTransactions({
      category: "Food",
      type: "expense",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      search: "coffee",
      page: 2,
      limit: 25
    });

    const path = vi.mocked(apiClient.apiFetch).mock.calls[0][0] as string;
    expect(path.startsWith("/api/v1/transactions?")).toBe(true);
    expect(path).toContain("category=Food");
    expect(path).toContain("type=expense");
    expect(path).toContain("startDate=2026-01-01");
    expect(path).toContain("endDate=2026-01-31");
    expect(path).toContain("search=coffee");
    expect(path).toContain("page=2");
    expect(path).toContain("limit=25");
  });
});
