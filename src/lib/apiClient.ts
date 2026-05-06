/**
 * Authenticated `fetch` helper: attaches JSON + Bearer token, parses JSON errors.
 */
import { getAccessToken } from "../features/auth/storage/authStorage";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

/** Performs a request to the backend API and returns the parsed JSON body as `T`. */
export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options?.headers ?? {});
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message ?? `Request failed with status ${response.status}`);
  }

  return payload as T;
}
