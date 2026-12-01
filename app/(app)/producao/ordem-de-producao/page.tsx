import { redirect } from "next/navigation";

// Dashboard e Kanban de OP ainda não existem; o endereço do módulo abre direto a gestão.
export default function OrdemProducaoPage() {
  redirect("/producao/ordem-de-producao/gestao");
}
