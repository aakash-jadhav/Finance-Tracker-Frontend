/**
 * Persists the JWT in `localStorage` for `apiFetch` and session restore on refresh.
 */
const TOKEN_KEY = "pft_access_token";

export function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

/** Returns the stored token or `null` if signed out. */
export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/** Removes the token (logout). */
export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}