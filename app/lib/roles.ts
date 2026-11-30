import type { UserRole } from "../types";

// Quem pode o quê, num lugar só. O backend confere tudo de novo (@Roles e escopo de filial);
// aqui é só para mostrar ou esconder telas e botões.

/** Lançam e editam produção, cadastros, ordens e usuários (área Admin). */
export const EDIT_ROLES: UserRole[] = ["manager", "analyst", "director", "admin"];

/** Excluem definitivamente. */
export const DELETE_ROLES: UserRole[] = ["manager", "director", "admin"];

/** Cadastram filiais (o gerente cuida da própria e das que criar). */
export const BRANCH_ROLES: UserRole[] = ["manager", "director", "admin"];

/** Veem e administram todas as filiais; por isso não precisam de filial própria. */
export const ALL_BRANCHES_ROLES: UserRole[] = ["director", "admin"];

export function hasRole(role: UserRole | undefined, roles: UserRole[]): boolean {
  return role !== undefined && roles.includes(role);
}

/**
 * Hierarquia de contas: só o administrador gerencia administradores; diretores, só administrador
 * e diretor. Os demais cargos qualquer um da área Admin gerencia (dentro das filiais dele).
 */
export function canHandleRole(actor: UserRole, role: UserRole): boolean {
  if (role === "admin") return actor === "admin";
  if (role === "director") return hasRole(actor, ALL_BRANCHES_ROLES);
  return true;
}
