/**
 * Public auth API calls (no Bearer header): register and login against `/api/v1/auth`.
 */
import type { AuthResponse, LoginPayload, RegisterPayload } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

type ApiError = { message?: string };

/** Extracts a user-facing message from a failed JSON response. */
async function parseError(res: Response): Promise<string> {
  try {
    const json = (await res.json()) as ApiError | { success?: boolean; message?: string };
    return json?.message ?? `Request failed with status ${res.status}`;
  } catch {
    return `Request failed with status ${res.status}`;
  }
}

/** POST register; throws with server message on failure. */
export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) throw new Error(await parseError(res));
  const json = (await res.json()) as { data: AuthResponse };

  return json.data;
}

/** POST login; returns user + access token on success. */
export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) throw new Error(await parseError(res));
  const json = (await res.json()) as { data: AuthResponse };

  return json.data;
}