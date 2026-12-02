"use client";

import { ReactNode } from "react";
import { HomeSummary, OperatorPerformance, StepBelowTarget, Totals } from "../../lib/api";
import { dayLabel, formatNumber, formatPct, formatPoints, formatShortDate } from "../../lib/format";
import { efficiencyStatus, plural, STATUS_TEXT_CLASS } from "../../lib/production";
import { ProgressBar } from "../producao/analise/SummaryCards";
import { STATUS_STYLE } from "../producao/analise/statusStyles";

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <header className="border-b border-zinc-200 pb-2">
        <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
        <p className="text-sm text-zinc-600">{description}</p>
      </header>
      {children}
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">{title}</p>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-2 text-sm text-zinc-500">{text}</p>;
}

function Pct({ value }: { value: number | null }) {
  return (
    <span className={`font-semibold tabular-nums ${STATUS_TEXT_CLASS[efficiencyStatus(value)]}`}>
      {formatPct(value)}
    </span>
  );
}

/** Eficiência grande + produzido/meta + barra até 120% com marca na meta. */
function ProductionCard({ title, totals, children }: { title: string; totals: Totals; children: ReactNode }) {
  const status = efficiencyStatus(totals.efficiency);
  return (
    <Panel title={title}>
      <p className={`text-3xl font-extrabold leading-tight tabular-nums ${STATUS_TEXT_CLASS[status]}`}>
        {formatPct(totals.efficiency)}
      </p>
      <p className="text-sm text-zinc-600">
        <span className="font-semibold tabular-nums text-zinc-900">{formatNumber(totals.produced)}</span> produzidas de{" "}
        <span className="tabular-nums">{formatNumber(totals.target)}</span> da meta
      </p>
      <ProgressBar value={totals.efficiency} color={STATUS_STYLE[status].hex} label={`Eficiência — ${title}`} />
      <div className="text-xs leading-relaxed text-zinc-600">{children}</div>
    </Panel>
  );
}

/**
 * Compara a % da meta (não a quantidade): o dia de hoje ainda está em andamento,
 * então comparar peças com um dia fechado sempre daria "abaixo" pela manhã.
 */
function PreviousDayComparison({ today, previous }: { today: Totals; previous: HomeSummary["previousDay"] }) {
  if (!previous) return <>Ainda não há outro dia com produção para comparar.</>;
  const reference = `${dayLabel(previous.date)} (${formatPct(previous.efficiency)})`;
  if (today.efficiency === null || previous.efficiency === null) {
    return <>Sem registros hoje. Último dia com produção: {reference}.</>;
  }
  const delta = today.efficiency - previous.efficiency;
  const tone = delta > 0 ? "text-green-600" : delta < 0 ? "text-red-600" : "text-zinc-600";
  const arrow = delta > 0 ? "▲" : delta < 0 ? "▼" : "=";
  return (
    <>
      <span className={`font-semibold ${tone}`}>
        {arrow} {formatPoints(delta)}
      </span>{" "}
      em relação a {reference}
    </>
  );
}

function CountCard({ label, value, detail, alert = false }: { label: string; value: number; detail: string; alert?: boolean }) {
  const color = alert && value > 0 ? "text-red-600" : "text-zinc-900";
  const border = alert && value > 0 ? "border-t-red-500" : "border-t-zinc-300";
  return (
    <div className={`flex flex-col gap-1 rounded-lg border border-t-4 border-zinc-200 bg-white p-4 ${border}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">{label}</p>
      <p className={`text-3xl font-extrabold tabular-nums ${color}`}>{value}</p>
      <p className="text-xs text-zinc-600">{detail}</p>
    </div>
  );
}

function OperatorList({ operators, empty, ranked = false }: { operators: OperatorPerformance[]; empty: string; ranked?: boolean }) {
  if (operators.length === 0) return <Empty text={empty} />;
  return (
    <ol className="flex flex-col divide-y divide-zinc-100">
      {operators.map((o, index) => (
        <li key={o.operatorId} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            {ranked && <span className="w-4 text-xs font-bold text-zinc-500">{index + 1}</span>}
            <span className="truncate font-medium text-zinc-800">{o.name}</span>
          </span>
          <span className="flex shrink-0 items-baseline gap-3">
            <span className="text-xs tabular-nums text-zinc-500">
              {formatNumber(o.produced)}/{formatNumber(o.target)}
            </span>
            <Pct value={o.efficiency} />
          </span>
        </li>
      ))}
    </ol>
  );
}

function StepList({ steps, hasRecords }: { steps: StepBelowTarget[]; hasRecords: boolean }) {
  if (steps.length === 0) {
    return <Empty text={hasRecords ? "Todas as etapas com registro hoje estão na meta." : "Nenhum registro hoje."} />;
  }
  return (
    <ul className="flex flex-col divide-y divide-zinc-100">
      {steps.map((step) => (
        <li key={step.cardId} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="min-w-0">
            <span className="font-medium text-zinc-800">{step.label}</span>
            <span className="ml-2 text-xs text-zinc-600">{step.product}</span>
          </span>
          <span className="flex shrink-0 items-baseline gap-3">
            <span className="text-xs tabular-nums text-zinc-500">
              {formatNumber(step.produced)}/{formatNumber(step.target)}
            </span>
            <Pct value={step.efficiency} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SummaryView({ data }: { data: HomeSummary }) {
  const { today, month, week, operators } = data;
  const weekText = week.start === week.end ? "hoje (segunda-feira)" : `desde ${dayLabel(week.start)}`;

  return (
    <div className="flex flex-col gap-8">
      <Section title="Produção" description="Realizado contra a meta, somando todas as etapas e operadores.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ProductionCard title="Produção do dia" totals={today}>
            <PreviousDayComparison today={today} previous={data.previousDay} />
          </ProductionCard>
          <ProductionCard title="Produção do mês" totals={month}>
            Acumulado de {formatShortDate(month.start)} a {formatShortDate(month.end)}.
          </ProductionCard>
        </div>
      </Section>

      <Section
        title="Desempenho dos operadores"
        description="Crítico = abaixo de 80% da meta, somando tudo o que o operador produziu no período."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CountCard label="Operadores cadastrados" value={operators.registered} detail="Ativos na filial" />
          <CountCard
            label="Críticos hoje"
            value={operators.criticalToday.length}
            detail="Abaixo de 80% no dia"
            alert
          />
          <CountCard
            label="Críticos na semana"
            value={operators.criticalWeek.length}
            detail={`Abaixo de 80% ${weekText}`}
            alert
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Panel title="Críticos hoje">
            <OperatorList operators={operators.criticalToday} empty="Nenhum operador crítico hoje." />
          </Panel>
          <Panel title="Críticos na semana">
            <OperatorList operators={operators.criticalWeek} empty="Nenhum operador crítico na semana." />
          </Panel>
          <Panel title="Melhores do dia">
            <OperatorList ranked operators={operators.top} empty="Nenhum registro hoje." />
          </Panel>
          <Panel title="Piores do dia">
            <OperatorList
              ranked
              operators={operators.bottom}
              empty={
                operators.top.length > 0
                  ? `Com ${plural(operators.top.length, "operador", "operadores")} no dia, todos já estão nos melhores.`
                  : "Nenhum registro hoje."
              }
            />
          </Panel>
        </div>
      </Section>

      <Section
        title="Etapas abaixo da meta hoje"
        description="Etapas (por produto) que ainda não chegaram a 100% da meta, da pior para a melhor."
      >
        <Panel title={plural(data.stepsBelowTarget.length, "etapa abaixo da meta", "etapas abaixo da meta")}>
          <StepList steps={data.stepsBelowTarget} hasRecords={today.target > 0} />
        </Panel>
      </Section>
    </div>
  );
}
