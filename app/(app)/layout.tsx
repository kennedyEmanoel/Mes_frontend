"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { BRANCH_ROLES, EDIT_ROLES, hasRole } from "../lib/roles";
import { ROLE_LABELS, SessionUser, UserRole } from "../types";

function Icon({ children, size = 18 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  home: <path d="m3 11 9-7 9 7M5 10v10h14V10M10 20v-6h4v6" />,
  producao: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="1.5" />
      <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M8.5 10h7M8.5 14h7" />
    </>
  ),
  admin: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="9" cy="6" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="9" cy="18" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
};

interface NavLink {
  label: string;
  href: string;
}

interface NavGroup {
  key: string;
  label: string;
  icon: ReactNode;
  /** Link direto (sem sub-opções) ou grupo que abre as sub-opções. */
  href?: string;
  children?: NavLink[];
}

function navFor(role: UserRole): NavGroup[] {
  const groups: NavGroup[] = [{ key: "home", label: "Início", icon: ICONS.home, href: "/home" }];

  groups.push({
    key: "producao",
    label: "Produção",
    icon: ICONS.producao,
    children: [
      { label: "Controle de produção", href: "/producao/controle" },
      { label: "Análise de desempenho", href: "/producao/analise" },
      { label: "Ordens de produção", href: "/producao/ordem-de-producao/gestao" },
      { label: "Produtos", href: "/producao/produtos" },
      { label: "Etapas", href: "/producao/etapas" },
      { label: "Painel detalhado", href: "/painel/detalhado" },
      { label: "Painel geral", href: "/painel/geral" },
    ],
  });

  if (hasRole(role, EDIT_ROLES)) {
    groups.push({
      key: "admin",
      label: "Administração",
      icon: ICONS.admin,
      children: [
        { label: "Usuários", href: "/admin" },
        ...(hasRole(role, BRANCH_ROLES) ? [{ label: "Filiais", href: "/admin/filiais" }] : []),
      ],
    });
  }

  return groups;
}

/** O link ativo é o de caminho mais longo que bate com a URL ("/admin/filiais" vence "/admin"). */
function activeHref(pathname: string, groups: NavGroup[]): string | null {
  const hrefs = groups.flatMap((g) => [g.href, ...(g.children ?? []).map((c) => c.href)]);
  return (
    hrefs
      .filter((href): href is string => !!href && (pathname === href || pathname.startsWith(`${href}/`)))
      .sort((a, b) => b.length - a.length)[0] ?? null
  );
}

const SIDEBAR_KEY = "production-metrics:sidebar-hidden";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  // Grupos abertos/fechados pelo usuário; sem escolha, abre o grupo da página atual.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  // Menu escondido deixa o módulo com a tela inteira (preferência guardada no navegador).
  const [sidebarHidden, setSidebarHidden] = useState(
    () => typeof window !== "undefined" && localStorage.getItem(SIDEBAR_KEY) === "1",
  );

  useEffect(() => {
    let cancelled = false;

    fetch("/api/me")
      .then((response) => {
        if (!response.ok) throw new Error("unauthenticated");
        return response.json();
      })
      .then((data) => {
        if (!cancelled) {
          setUser(data.user);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) router.push("/login");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  function toggleSidebar() {
    setSidebarHidden((hidden) => {
      localStorage.setItem(SIDEBAR_KEY, hidden ? "0" : "1");
      return !hidden;
    });
  }

  if (loading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <p className="text-sm text-zinc-600">Carregando...</p>
      </main>
    );
  }

  const groups = navFor(user.role);
  const current = activeHref(pathname, groups);

  return (
    <div className="flex min-h-full flex-1">
      {!sidebarHidden && (
        <aside className="flex w-60 shrink-0 flex-col bg-emerald-950 text-emerald-100">
          <Link href="/home" className="px-5 py-4 text-lg font-extrabold tracking-tight text-white">
            Production <span className="text-emerald-400">Metrics</span>
          </Link>

          <nav className="flex flex-1 flex-col gap-1 px-3 pb-4">
            {groups.map((group) => {
              const groupActive =
                group.href === current || (group.children ?? []).some((c) => c.href === current);

              if (!group.children) {
                return (
                  <Link
                    key={group.key}
                    href={group.href!}
                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      groupActive ? "bg-emerald-800 text-white" : "hover:bg-emerald-900"
                    }`}
                  >
                    <Icon>{group.icon}</Icon>
                    {group.label}
                  </Link>
                );
              }

              const open = toggled[group.key] ?? groupActive;
              return (
                <div key={group.key}>
                  <button
                    type="button"
                    onClick={() => setToggled((state) => ({ ...state, [group.key]: !open }))}
                    aria-expanded={open}
                    className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-emerald-900 ${
                      groupActive ? "text-white" : ""
                    }`}
                  >
                    <Icon>{group.icon}</Icon>
                    <span className="flex-1 text-left">{group.label}</span>
                    <span className={`transition-transform ${open ? "rotate-180" : ""}`}>
                      <Icon size={16}>{ICONS.chevron}</Icon>
                    </span>
                  </button>

                  {open && (
                    <ul className="mb-1 ml-5 mt-1 flex flex-col gap-0.5 border-l border-emerald-800 pl-3">
                      {group.children.map((child) => {
                        const active = child.href === current;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              aria-current={active ? "page" : undefined}
                              className={`block rounded-md px-3 py-1.5 text-sm transition-colors ${
                                active
                                  ? "bg-emerald-500 font-semibold text-emerald-950"
                                  : "text-emerald-200 hover:bg-emerald-900 hover:text-white"
                              }`}
                            >
                              {child.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarHidden ? "Mostrar menu" : "Esconder menu (tela cheia)"}
              title={sidebarHidden ? "Mostrar menu" : "Esconder menu (tela cheia)"}
              className="rounded-md p-2 text-zinc-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
            >
              <Icon size={20}>{ICONS.menu}</Icon>
            </button>
            {sidebarHidden && (
              <span className="text-base font-extrabold tracking-tight text-zinc-900">
                Production <span className="text-emerald-600">Metrics</span>
              </span>
            )}
          </div>

          <Link href="/profile" className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-zinc-900">{user.name}</p>
              <p className="text-xs text-zinc-600">{ROLE_LABELS[user.role]}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Icon size={20}>{ICONS.user}</Icon>
            </div>
          </Link>
        </header>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
