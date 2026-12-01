"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "../../../components/ConfirmDialog";
import { Branch, useBranches } from "../../../lib/branches";
import { BRANCH_ROLES, EDIT_ROLES } from "../../../lib/roles";
import { UserRole } from "../../../types";
import { AdminTabs } from "../AdminTabs";
import { BranchFormModal } from "./BranchFormModal";

export default function FiliaisPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole | null>(null);
  // Gerente: a própria filial e as que ele criou. Diretor e administrador: todas.
  const { branches, loading, error, reload } = useBranches("mine");
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const [deleting, setDeleting] = useState<Branch | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/me")
      .then((response) => {
        if (!response.ok) throw new Error("unauthenticated");
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        const userRole = data.user.role as UserRole;
        if (!BRANCH_ROLES.includes(userRole)) {
          router.push(EDIT_ROLES.includes(userRole) ? "/admin" : "/home");
          return;
        }
        setRole(userRole);
      })
      .catch(() => {
        if (!cancelled) router.push("/login");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function deleteBranch(branch: Branch) {
    const response = await fetch(`/api/branches/${branch.id}`, { method: "DELETE" });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.message ?? "Não foi possível excluir a filial.");
    }
    setDeleting(null);
    reload();
  }

  if (!role || loading) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <p className="text-sm text-zinc-500">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="px-6 py-6">
      <AdminTabs role={role} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold text-zinc-900">Filiais</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {role === "manager"
              ? "Você cuida da sua filial e das filiais que criar."
              : "Usuários, operadores, ordens e cartões de produção pertencem a uma filial."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
        >
          Nova filial
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-zinc-500">Nome</th>
              <th className="w-40 px-4 py-3 text-left font-medium text-zinc-500">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {branches.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-4 py-6 text-center text-zinc-500">
                  Nenhuma filial cadastrada ainda. Use &quot;Nova filial&quot; para começar.
                </td>
              </tr>
            ) : (
              branches.map((branch) => (
                <tr key={branch.id}>
                  <td className="px-4 py-3 text-zinc-900">{branch.name}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setEditing(branch)}
                        className="text-sm font-medium text-zinc-700 hover:text-zinc-900"
                      >
                        Renomear
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(branch)}
                        className="text-sm font-medium text-red-600 hover:text-red-700"
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing !== null && (
        <BranchFormModal
          editingBranch={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Excluir filial"
          onConfirm={() => deleteBranch(deleting)}
          onClose={() => setDeleting(null)}
        >
          <p>
            Excluir a filial <strong>{deleting.name}</strong>?
          </p>
          <p className="mt-2 text-zinc-500">
            Só é possível excluir uma filial vazia: sem usuários, operadores, ordens ou cartões de
            produção.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
