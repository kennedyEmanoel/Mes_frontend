import { redirect } from "next/navigation";

// As opções de Produção ficam no menu lateral; o endereço do módulo abre direto o controle.
export default function ProducaoPage() {
  redirect("/producao/controle");
}
