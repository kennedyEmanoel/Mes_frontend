/**
 * Aviso da demonstração pública: aparece só com NEXT_PUBLIC_DEMO_MODE=true (na Vercel).
 * Os dados são apagados todo dia pelo reset do backend, e qualquer visitante é administrador.
 */
export function DemoNotice() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return null;

  return (
    <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
      Ambiente de demonstração: os dados são apagados todos os dias. Não use e-mails nem senhas
      reais.
    </p>
  );
}
