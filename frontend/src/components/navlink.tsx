"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navlink = [
  { href: "/projects", label: "Projects" },
  { href: "/tasks", label: "Tasks" },
];

const Navlinks = () => {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {navlink.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={`rounded-md px-3 py-2 text-sm font-medium transition ${
            isActive(href)
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
};

export default Navlinks;
