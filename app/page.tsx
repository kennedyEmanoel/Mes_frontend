import Link from "next/link";
import type { ReactNode } from "react";

// Página de apresentação (pública): explica o sistema antes do login.
// As "telas" abaixo são ilustrações feitas com HTML (valores fictícios), não prints do sistema.

const GRADIENT = "bg-gradient-to-br from-emerald-600 to-green-500";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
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

function Chevron() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m8 4 8 8-8 8"
        stroke="#059669"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// --- Ilustrações ---

function MockWindow({
  title,
  dark = false,
  children,
}: {
  title: string;
  dark?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border shadow-2xl shadow-zinc-900/20 ${
        dark ? "border-zinc-800 bg-zinc-950" : "border-zinc-200 bg-white"
      }`}
    >
      <div
        className={`flex items-center gap-2 px-4 py-2.5 ${dark ? "bg-zinc-900" : "bg-zinc-900"}`}
      >
        <span className="text-xs font-bold text-white">
          Prodution<span className="text-emerald-400">MES</span>
        </span>
        <span className="truncate text-xs text-zinc-400">· {title}</span>
      </div>
      {children}
    </div>
  );
}

const TV_STEPS = [
  { name: "Montagem", produced: 1180, target: 1200 },
  { name: "Soldagem · Cabos", produced: 905, target: 1000 },
  { name: "Revisão", produced: 610, target: 800 },
  { name: "Gravação · Firmware", produced: 1240, target: 1200 },
];

function barColor(efficiency: number) {
  if (efficiency >= 100) return "bg-emerald-500";
  if (efficiency >= 80) return "bg-amber-500";
  return "bg-red-500";
}

function TvPanelMock() {
  return (
    <MockWindow title="Painel geral · Filial 1 · 10:00 – 11:00" dark>
      <div className="space-y-3 p-4">
        {TV_STEPS.map((step) => {
          const efficiency = Math.round((step.produced / step.target) * 100);
          return (
            <div key={step.name}>
              <div className="flex items-baseline justify-between text-zinc-300">
                <span className="text-sm font-medium">{step.name}</span>
                <span className="text-lg font-bold text-white">
                  {efficiency}%
                  <span className="ml-1 text-xs font-normal text-zinc-500">
                    {step.produced}/{step.target}
                  </span>
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-zinc-800">
                <div
                  className={`h-2 rounded-full ${barColor(efficiency)}`}
                  style={{ width: `${Math.min(efficiency, 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </MockWindow>
  );
}

const CARD_ROWS = [
  { slot: "07:12 – 08:00", a: [32, 34], b: [32, 27] },
  { slot: "08:00 – 09:00", a: [40, 43], b: [40, 30] },
  { slot: "09:15 – 10:00", a: [30, 31], b: [30, 29] },
  { slot: "10:00 – 11:00", a: [40, 41], b: [40, 36] },
];

function cellClass([target, produced]: number[]) {
  const efficiency = (produced / target) * 100;
  if (efficiency >= 100) return "bg-emerald-50 text-emerald-700";
  if (efficiency >= 80) return "bg-amber-50 text-amber-700";
  return "bg-red-50 text-red-700";
}

function CardMock() {
  return (
    <MockWindow title="Controle · Montagem · Produto 1">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-zinc-500">
            <th className="px-4 py-2 text-left font-medium">Faixa</th>
            <th className="px-2 py-2 text-center font-medium">Operador 1</th>
            <th className="px-2 py-2 text-center font-medium">Operador 2</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {CARD_ROWS.map((row) => (
            <tr key={row.slot}>
              <td className="px-4 py-2 text-zinc-600">{row.slot}</td>
              {[row.a, row.b].map((cell, index) => (
                <td key={index} className="px-2 py-1.5">
                  <span
                    className={`block rounded-md px-2 py-1 text-center font-medium ${cellClass(cell)}`}
                  >
                    {cell[1]}
                    <span className="font-normal opacity-60"> / {cell[0]}</span>
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-400">
        Realizado / meta de cada operador, faixa a faixa
      </p>
    </MockWindow>
  );
}

const ANALYSIS_BARS = [92, 88, 101, 76, 95, 104, 99, 71, 97, 102, 94, 108];

function AnalysisMock() {
  return (
    <MockWindow title="Análise · Operador 3 · 4 semanas">
      <div className="p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            {
              label: "Eficiência",
              value: "93,5%",
              className: "text-amber-600",
            },
            {
              label: "Dias na meta",
              value: "9 / 20",
              className: "text-zinc-900",
            },
            { label: "Pior faixa", value: "08:00", className: "text-red-600" },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-lg bg-zinc-50 px-2 py-2">
              <p className="text-[11px] text-zinc-500">{kpi.label}</p>
              <p className={`text-lg font-bold ${kpi.className}`}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex h-28 items-end gap-1.5 border-b border-zinc-200">
          {ANALYSIS_BARS.map((value, index) => (
            <div
              key={index}
              className={`flex-1 rounded-t ${barColor(value)}`}
              style={{ height: `${value - 40}%` }}
            />
          ))}
        </div>
        <div className="mt-3 flex gap-2 text-xs">
          <span className="rounded border border-zinc-300 px-2 py-1 text-zinc-600">
            Excel
          </span>
          <span className="rounded border border-zinc-300 px-2 py-1 text-zinc-600">
            PDF
          </span>
        </div>
      </div>
    </MockWindow>
  );
}

/** Faixa de indicadores: o que o gestor vê de relance. */
function KpiStrip() {
  const kpis = [
    {
      label: "Produzido hoje",
      value: "2.595",
      detail: "meta 2.800",
      className: "text-zinc-800",
    },
    {
      label: "Eficiência",
      value: "92,7%",
      detail: "próximo da meta",
      className: "text-amber-600",
    },
    {
      label: "Faixas críticas",
      value: "3",
      detail: "abaixo de 80%",
      className: "text-red-600",
    },
  ];
  return (
    <div className="flex w-full max-w-md divide-x divide-zinc-200 rounded-2xl border border-zinc-200 bg-white py-4 shadow-xl shadow-zinc-900/10">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="flex-1 px-4 text-center">
          <p className="text-xs font-semibold text-zinc-500">{kpi.label}</p>
          <p className={`mt-1 text-3xl font-bold ${kpi.className}`}>
            {kpi.value}
          </p>
          <p className="text-xs text-zinc-400">{kpi.detail}</p>
        </div>
      ))}
    </div>
  );
}

// --- Seções ---

/** Bloco de destaque: cartão com a frase principal sobreposto a uma ilustração da tela. */
function Highlight({
  title,
  text,
  visual,
  reverse = false,
}: {
  title: string;
  text: string;
  visual: ReactNode;
  reverse?: boolean;
}) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="grid items-center md:grid-cols-12">
        <div
          className={`${GRADIENT} rounded-2xl px-8 py-12 md:col-span-7 md:row-start-1 md:px-12 md:py-16 ${
            reverse ? "md:col-start-6" : "md:col-start-1"
          }`}
        >
          <h2
            className={`text-3xl font-semibold leading-tight text-white md:text-4xl ${reverse ? "md:pl-24" : "md:pr-24"}`}
          >
            {title}
          </h2>
        </div>
        <div
          className={`relative z-10 -mt-6 px-4 md:col-span-6 md:row-start-1 md:mt-0 md:px-0 ${
            reverse ? "md:col-start-1" : "md:col-start-7"
          }`}
        >
          {visual}
        </div>
      </div>
      <p
        className={`mt-6 max-w-xl text-zinc-600 ${reverse ? "" : "md:ml-auto"}`}
      >
        {text}
      </p>
    </section>
  );
}

const FEATURES = [
  {
    title: "Controle hora a hora",
    text: "Cartão do dia por produto, etapa e variação, com meta e realizado de cada operador por faixa de horário.",
    icon: <path d="M4 5h16v14H4zM8 9h8M8 13h8M8 17h5" />,
  },
  {
    title: "Painéis de TV",
    text: "Visão detalhada e geral da linha em tela cheia, atualizada sozinha a cada 30 segundos.",
    icon: <path d="M3 4h18v12H3zM8 20h8M12 16v4" />,
  },
  {
    title: "Análise de desempenho",
    text: "Eficiência, tendência, pontos críticos e mapa dia × faixa, com exportação para Excel e PDF.",
    icon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  },
  {
    title: "Ordens de produção",
    text: "Ordens com produto, quantidade, prazos e etapas, cada etapa com seus responsáveis.",
    icon: <path d="M5 5h14v16H5zM9 3h6v4H9zM9 13l2 2 4-4" />,
  },
  {
    title: "Cadastros integrados",
    text: "Produtos, etapas e variações. Os operadores vêm dos usuários do sistema, sem cadastro duplicado.",
    icon: <path d="M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5" />,
  },
  {
    title: "Filiais e perfis de acesso",
    text: "Várias filiais e cinco perfis: operador, analista, gerente, diretor e administrador.",
    icon: (
      <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5M17.5 14.5a5.5 5.5 0 0 1 3 4.5" />
    ),
  },
];

const STEPS = [
  {
    title: "Cadastre",
    text: "Filiais, produtos, etapas e os usuários de cada filial.",
  },
  {
    title: "Abra o cartão do dia",
    text: "Escolha produto e etapa e escale os operadores.",
  },
  {
    title: "Lance hora a hora",
    text: "Meta e realizado de cada faixa, direto na grade.",
  },
  {
    title: "Acompanhe e analise",
    text: "Painéis de TV ao vivo e análise com exportação.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="sticky top-0 z-20 border-b border-zinc-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link
            href="/"
            className="text-xl font-extrabold tracking-tight text-zinc-900"
          >
            Prodution<span className="text-emerald-600">MES</span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-zinc-600 md:flex">
            <a href="#inicio" className="hover:text-zinc-900">
              Início
            </a>
            <a href="#destaques" className="hover:text-zinc-900">
              Destaques
            </a>
            <a href="#funcionalidades" className="hover:text-zinc-900">
              Funcionalidades
            </a>
            <a href="#como-funciona" className="hover:text-zinc-900">
              Como funciona
            </a>
          </nav>
          <Link
            href="/login"
            className="rounded-md bg-zinc-800 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white hover:bg-zinc-700"
          >
            Acessar sistema
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section
          id="inicio"
          className="scroll-mt-20 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-12 pt-16 md:grid-cols-12 md:pt-24"
        >
          <div className="md:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
              Controle de produção para o chão de fábrica
            </p>
            <h1 className="mt-4 text-5xl font-medium leading-[1.05] tracking-tight text-zinc-700 md:text-6xl">
              Cada hora da produção,{" "}
              <span className="text-emerald-600">à vista</span> de toda a fábrica
            </h1>
            <p className="mt-6 max-w-xl text-lg text-zinc-600">
              O ProdutionMES troca o quadro de papel por dados: o líder lança
              meta e realizado de cada operador, a linha acompanha nos painéis
              de TV e a gestão enxerga onde está a perda.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className={`${GRADIENT} rounded-md px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:opacity-90`}
              >
                Acessar o sistema
              </Link>
              <Link
                href="/register"
                className="rounded-md border border-zinc-300 px-6 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Criar conta
              </Link>
            </div>
          </div>
          <div className="flex justify-center md:col-span-5 md:justify-end">
            <KpiStrip />
          </div>
        </section>

        <div id="destaques" className="scroll-mt-20">
          <Highlight
            title="Painéis de TV que mostram a linha em tempo real."
            text="Coloque o painel numa TV perto da linha: cada etapa mostra o realizado contra a meta da faixa atual, com cores que qualquer um entende de longe. Atualiza sozinho, sem ninguém mexer."
            visual={<TvPanelMock />}
          />
          <Highlight
            reverse
            title="O cartão do dia no lugar do quadro de papel."
            text="O líder abre o cartão do produto e da etapa, escala os operadores e lança faixa a faixa. Nada de planilha para digitar no fim do turno: o dado já nasce no sistema."
            visual={<CardMock />}
          />
          <Highlight
            title="Análise que aponta onde a produção perde."
            text="Escolha operador, produto e período: eficiência, tendência semana a semana, dias e faixas críticas e o mapa dia × faixa. Tudo exportável para Excel e PDF para a reunião de resultados."
            visual={<AnalysisMock />}
          />
        </div>

        <section id="funcionalidades" className="scroll-mt-20 bg-zinc-50">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="flex items-center gap-2">
              <Chevron />
              <h2 className="text-3xl font-medium tracking-tight text-zinc-700">
                Tudo o que a produção precisa
              </h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <article
                  key={feature.title}
                  className="rounded-xl border border-zinc-200 bg-white p-6"
                >
                  <div
                    className={`${GRADIENT} flex h-10 w-10 items-center justify-center rounded-lg text-white`}
                  >
                    <Icon>{feature.icon}</Icon>
                  </div>
                  <h3 className="mt-4 font-semibold text-zinc-900">
                    {feature.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-600">
                    {feature.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          className="scroll-mt-20 mx-auto max-w-6xl px-6 py-16"
        >
          <div className="flex items-center gap-2">
            <Chevron />
            <h2 className="text-3xl font-medium tracking-tight text-zinc-700">
              Como funciona
            </h2>
          </div>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-l-2 border-emerald-200 pl-4">
                <span className="text-sm font-bold text-emerald-600">
                  Passo {index + 1}
                </span>
                <h3 className="mt-1 font-semibold text-zinc-900">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm text-zinc-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="px-6 pb-16">
          <div
            className={`${GRADIENT} mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl px-8 py-10 md:flex-row md:items-center md:px-12`}
          >
            <div>
              <h2 className="text-2xl font-semibold text-white md:text-3xl">
                Pronto para acompanhar sua produção?
              </h2>
              <p className="mt-1 text-emerald-50">
                Entre com sua conta ou peça acesso ao gestor da sua filial.
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/login"
                className="rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className="rounded-md border border-white/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Criar conta
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-6 text-sm text-zinc-500">
          <span className="font-bold text-zinc-700">
            Prodution<span className="text-emerald-600">MES</span>
          </span>
          <span>Controle de produção hora a hora</span>
        </div>
      </footer>
    </div>
  );
}
