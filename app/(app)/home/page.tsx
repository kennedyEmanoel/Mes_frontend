"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HomeSummary } from "../../lib/api";
import { useBranches } from "../../lib/branches";
import { dayLabel } from "../../lib/format";
import { localToday } from "../../lib/production";
import { SessionUser } from "../../types";
import { SummaryView } from "./SummaryView";

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message ?? "Não foi possível carregar os dados.");
  return body as T;
}

interface SummaryResult {
  query: string;
  data: HomeSummary | null;
  error: string | null;
}

export default function HomePage() {
  const router = useRouter();
  // "Hoje" do navegador: o servidor pode estar em UTC e virar o dia antes.
  const [today] = useState(() => localToday());
  const [user, setUser] = useState<SessionUser | null>(null);
  const { branches } = useBranches("mine");
  const [branchId, setBranchId] = useState<number | null>(null);
  const [result, setResult] = useState<SummaryResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<{ user: SessionUser }>("/api/me")
      .then(({ user: sessionUser }) => {
        if (cancelled) return;
        setUser(sessionUser);
        setBranchId(sessionUser.branchId);
      })
      .catch(() => {
        if (!cancelled) router.push("/login");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const query = user
    ? new URLSearchParams({
        date: today,
        ...(branchId ? { branch_id: String(branchId) } : {}),
      }).toString()
    : null;

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    getJson<HomeSummary>(`/api/dashboard/summary?${query}`)
      .then((data) => {
        if (!cancelled) setResult({ query, data, error: null });
      })
      .catch((e) => {
        const message = e instanceof Error ? e.message : "Não foi possível carregar os dados.";
        if (!cancelled) setResult({ query, data: null, error: message });
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  // Ao trocar de filial, o resumo anterior fica na tela até o novo chegar.
  const loading = query !== null && result?.query !== query;

  return (
    <div className="px-6 py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-base font-semibold text-zinc-900">Início</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Resumo da produção de {dayLabel(today)}
            {loading && result && <span className="ml-2 text-xs text-zinc-500">Atualizando...</span>}
          </p>
        </div>
        {user && branches.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-zinc-600">
            Filial
            <select
              value={branchId ?? ""}
              onChange={(e) => setBranchId(Number(e.target.value) || null)}
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500"
            >
              {user.branchId === null && <option value="">Todas</option>}
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="mt-6">
        {result?.error && (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
            {result.error}
          </div>
        )}
        {!result && <p className="text-sm text-zinc-500">Carregando...</p>}
        {result?.data && <SummaryView data={result.data} />}
      </div>
    </div>
  );
}
