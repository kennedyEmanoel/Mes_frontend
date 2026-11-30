"use client";

import { useEffect, useState } from "react";

export interface Branch {
  id: number;
  name: string;
}

/**
 * Filiais vindas da API (cadastradas em Admin → Filiais), nunca fixas no código.
 * - "mine": as que o usuário logado pode ver e alterar (todas, para diretor e administrador).
 * - "all": todas, sem login; usada no autocadastro.
 */
export function useBranches(scope: "mine" | "all" = "mine") {
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetch(scope === "mine" ? "/api/branches/mine" : "/api/branches")
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (cancelled) return;
        if (response.ok) {
          setBranches(body as Branch[]);
          setError(null);
        } else {
          setError(body?.message ?? "Não foi possível carregar as filiais.");
        }
      })
      .catch(() => {
        if (!cancelled) setError("Não foi possível carregar as filiais.");
      });

    return () => {
      cancelled = true;
    };
  }, [scope, version]);

  return {
    branches: branches ?? [],
    loading: branches === null && error === null,
    error,
    reload: () => setVersion((current) => current + 1),
  };
}

export function branchName(branches: Branch[], branchId: number | null): string {
  return branches.find((branch) => branch.id === branchId)?.name ?? "-";
}
