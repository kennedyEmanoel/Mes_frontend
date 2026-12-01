"use client";

import { FormEvent, useState } from "react";
import { Branch } from "../../../lib/branches";

interface BranchFormModalProps {
  editingBranch: Branch | null;
  onClose: () => void;
  onSaved: () => void;
}

export function BranchFormModal({ editingBranch, onClose, onSaved }: BranchFormModalProps) {
  const [name, setName] = useState(editingBranch?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Informe o nome da filial.");
      return;
    }

    setSubmitting(true);
    setError(null);
    const response = await fetch(
      editingBranch ? `/api/branches/${editingBranch.id}` : "/api/branches",
      {
        method: editingBranch ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      },
    ).catch(() => null);

    if (response?.ok) {
      onSaved();
      return;
    }
    const body = await response?.json().catch(() => null);
    setError(body?.message ?? "Não foi possível salvar a filial.");
    setSubmitting(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-lg">
        <h2 className="text-base font-semibold text-zinc-900">
          {editingBranch ? "Renomear filial" : "Nova filial"}
        </h2>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="branch-name" className="block text-sm font-medium text-zinc-700">
              Nome
            </label>
            <input
              id="branch-name"
              type="text"
              value={name}
              maxLength={60}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error !== null}
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder="Ex.: Curitiba"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
