"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRANCH_ROLES, hasRole } from "../../lib/roles";
import { UserRole } from "../../types";

export function AdminTabs({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const tabs = [
    { href: "/admin", label: "Usuários", active: pathname === "/admin" },
    ...(hasRole(role, BRANCH_ROLES)
      ? [{ href: "/admin/filiais", label: "Filiais", active: pathname.startsWith("/admin/filiais") }]
      : []),
  ];

  return (
    <nav className="mb-6 flex gap-1 border-b border-zinc-200">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
            tab.active
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-zinc-600 hover:text-zinc-800"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
