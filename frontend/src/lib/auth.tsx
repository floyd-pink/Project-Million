"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AUTH_EVENT, TOKEN_KEY, USER_KEY, clearSession } from "./api-client";
import { authApi } from "./services";
import type { AuthUser, LoginRequest, RegisterRequest } from "@/types/api";

export type SessionUser = AuthUser & { id: number };

interface AuthContextValue {
  user: SessionUser | null;
  ready: boolean;
  login: (b: LoginRequest) => Promise<void>;
  register: (b: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function subscribe(cb: () => void) {
  window.addEventListener(AUTH_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(AUTH_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const getRawUser = () => localStorage.getItem(USER_KEY);
const getServerRawUser = () => null;
const subscribeNever = () => () => {};

function idFromToken(token: string): number {
  const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(atob(payload)).sub as number;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();

  const raw = useSyncExternalStore(subscribe, getRawUser, getServerRawUser);
  const ready = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const user = useMemo<SessionUser | null>(
    () => (raw ? JSON.parse(raw) : null),
    [raw],
  );

  const login = useCallback(async (b: LoginRequest) => {
    const res = await authApi.login(b);
    const u: SessionUser = { ...res.user, id: idFromToken(res.accessToken) };
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  const register = useCallback(
    async (b: RegisterRequest) => {
      await authApi.register(b);
      await login({ email: b.email, password: b.password });
    },
    [login],
  );

  const logout = useCallback(() => {
    clearSession();
    qc.clear();
    router.replace("/login");
  }, [qc, router]);

  const value = useMemo(
    () => ({ user, ready, login, register, logout }),
    [user, ready, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
