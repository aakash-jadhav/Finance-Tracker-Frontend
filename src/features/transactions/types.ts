/**
 * Client-side transaction entity and filter params aligned with the backend list API.
 */
export type TransactionType = "income" | "expense";

export type Transaction = {
  _id: string;
  amount: number;
  type: TransactionType;
  category: string;
  description?: string;
  date: string;
};

export type TransactionFilters = {
  startDate?: string;
  endDate?: string;
  category?: string;
  type?: TransactionType;
  search?: string;
  page?: number;
  limit?: number;
};
