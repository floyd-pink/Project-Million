import type { ApiErrorBody } from "@/types/api";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export const TOKEN_KEY = "token";
export const USER_KEY = "user";
export const AUTH_EVENT = "auth-changed";

export class ApiError extends Error {
  status: number;
  messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages.join(", "));
    this.status = status;
    this.messages = messages;
  }
}

export function getToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

/** Single entry point for every backend call. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();

  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, ["Cannot reach the server. Is the backend running?"]);
  }

  if (!res.ok) {
    const body: ApiErrorBody | null = await res.json().catch(() => null);

    // Token expired (1h) or invalid: log out. Login failures have no token, so they skip this.
    if (res.status === 401 && token) {
      clearSession();
    }

    const msg = body?.message ?? res.statusText ?? "Something went wrong";
    throw new ApiError(res.status, Array.isArray(msg) ? msg : [msg]);
  }

  return res.json() as Promise<T>;
}

export function toQuery(params: object): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
