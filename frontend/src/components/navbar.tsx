"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui";
import Navlinks from "./navlink";
import { APP_NAME } from "@/config/branding";

const HIDDEN_ON = ["/login", "/register"];

export default function Navbar() {
  const pathname = usePathname();
  const { user, ready, logout } = useAuth();

  if (!ready || !user || HIDDEN_ON.includes(pathname)) return null;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/projects" className="text-lg font-semibold">
            {APP_NAME}
          </Link>
          <Navlinks />
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-600">{user.name}</span>
          <Button variant="secondary" onClick={logout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
