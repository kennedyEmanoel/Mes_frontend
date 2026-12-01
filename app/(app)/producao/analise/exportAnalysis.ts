// Exportação da análise de desempenho para Excel (.xlsx) e PDF.
//
// Tudo sai do mesmo objeto que a tela mostra (PerformanceAnalysis): nada é consultado de novo.
// Cada tabela é definida uma vez só (analysisTables) e o Excel e o PDF desenham a partir dela,
// para os dois arquivos nunca divergirem. As bibliotecas são carregadas só no clique (import
// dinâmico), para não pesar o carregamento da página para quem não exporta.

import type { CellObject, Row, Sheet } from "write-excel-file/universal";
import {
  dayLabel,
  formatNumber,
  formatPct,
  formatPeriod,
  formatPoints,
  formatSigned,
  formatSlot,
  weekdayName,
} from "../../../lib/format";
import type {
  ConsistencyLevel,
  PerformanceAnalysis,
  TrendDirection,
} from "../../../lib/performance";
import { plural } from "../../../lib/production";
import { STATUS_STYLE } from "./statusStyles";

// --- Definição das tabelas (compartilhada pelo Excel e pelo PDF) ---

/**
 * Como cada coluna é mostrada. O valor guardado é sempre o "cru" (número, data ISO, texto); o
 * Excel aplica um formato numérico (dá para fazer contas) e o PDF escreve o texto formatado.
 */
export type ColumnKind = "text" | "slot" | "date" | "int" | "decimal" | "signed" | "pct";

export type CellValue = string | number | null;

export interface ColumnSpec {
  header: string;
  kind: ColumnKind;
  /** Largura no Excel, em "caracteres". */
  width: number;
}

export interface TableSpec {
  /** Título da seção no PDF. */
  title: string;
  /** Nome da aba no Excel (máximo de 31 caracteres). */
  sheet: string;
  columns: ColumnSpec[];
  rows: CellValue[][];
  /** Observação mostrada abaixo do título (ex.: lista limitada às piores ocorrências). */
  note?: string;
}

const CONSISTENCY_LABEL: Record<ConsistencyLevel, string> = {
  high: "Alta",
  moderate: "Moderada",
  low: "Baixa",
  insufficient: "Dados insuficientes",
};

const TREND_LABEL: Record<TrendDirection, string> = {
  rising: "Produtividade subindo",
  falling: "Produtividade caindo",
  stable: "Produtividade estável",
  insufficient: "Dados insuficientes",
};

const col = (header: string, kind: ColumnKind, width = 12): ColumnSpec => ({
  header,
  kind,
  width,
});

/** Título e subtítulo do relatório, iguais ao cabeçalho da tela. */
export function reportHeading(data: PerformanceAnalysis) {
  const { filter } = data;
  const variation = filter.variation !== "all" ? ` · ${filter.variationLabel}` : "";
  return {
    title: `Análise de desempenho — ${filter.operator}`,
    subtitle:
      `${filter.stepTemplate}${variation} · ${filter.product} · ` +
      `${formatPeriod(filter.start, filter.end)} (${plural(filter.periodDays, "dia", "dias")})`,
  };
}

/** "analise-operador-3-produto-1-2026-11-03-a-2026-11-30.xlsx" */
export function exportFileName(data: PerformanceAnalysis, extension: "xlsx" | "pdf"): string {
  const slug = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const { filter } = data;
  return `analise-${slug(filter.operator)}-${slug(filter.product)}-${filter.start}-a-${filter.end}.${extension}`;
}

/** Indicadores do resumo ("Análise geral"), com o valor cru e o tipo de cada um. */
export function summaryRows(data: PerformanceAnalysis): [string, CellValue, ColumnKind][] {
  const o = data.overall;
  const trend = data.trend;
  const dayText = (day: { date: string; efficiency: number } | null) =>
    day ? `${dayLabel(day.date)} (${formatPct(day.efficiency)})` : null;
  const slotText = (slot: { timeSlot: string; efficiency: number } | null) =>
    slot ? `${formatSlot(slot.timeSlot)} (${formatPct(slot.efficiency)})` : null;

  return [
    ["Produzido", o.totalProduced, "int"],
    ["Meta", o.totalTarget, "int"],
    ["Saldo (produzido − meta)", o.balance, "signed"],
    ["Eficiência geral", o.overallEfficiency, "pct"],
    ["Situação", STATUS_STYLE[o.status].label, "text"],
    ["Eficiência média diária", o.averageDailyEfficiency, "pct"],
    ["Dias na meta", o.daysOnTarget, "int"],
    ["Dias com eficiência calculada", o.daysWithEfficiency, "int"],
    ["% dos dias na meta", o.percentDaysOnTarget, "pct"],
    ["Dias úteis no período", o.workdaysInPeriod, "int"],
    ["Dias com registro", o.recordedDays, "int"],
    ["Dias úteis sem registro", o.workdaysWithoutRecords, "int"],
    ["Faixas registradas", o.recordedSlots, "int"],
    ["Meta horária média", o.hourlyTarget.average, "decimal"],
    ["Meta horária mínima", o.hourlyTarget.min, "int"],
    ["Meta horária máxima", o.hourlyTarget.max, "int"],
    ["Melhor dia", dayText(o.bestDay), "text"],
    ["Pior dia", dayText(o.worstDay), "text"],
    ["Melhor faixa", slotText(o.bestSlot), "text"],
    ["Pior faixa", slotText(o.worstSlot), "text"],
    ["Consistência", CONSISTENCY_LABEL[o.consistency.level], "text"],
    ["Coeficiente de variação diária", o.consistency.coefficientOfVariation, "pct"],
    ["Tendência", TREND_LABEL[trend.direction], "text"],
    [
      "Variação no período",
      trend.periodChange === null ? null : formatPoints(trend.periodChange),
      "text",
    ],
  ];
}

/** As tabelas da análise detalhada, na ordem em que aparecem no relatório. */
export function analysisTables(data: PerformanceAnalysis): TableSpec[] {
  const { critical, trend } = data;
  const status = (recorded: boolean, label: string) => (recorded ? label : "Sem registro");

  const tables: TableSpec[] = [
    {
      title: "Dias críticos",
      sheet: "Dias críticos",
      note: `Dias abaixo de ${formatPct(critical.threshold, 0)} da meta.`,
      columns: [
        col("Data", "date"),
        col("Dia", "text", 6),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Déficit", "int", 10),
        col("Eficiência", "pct", 11),
      ],
      rows: critical.days.map((d) => [
        d.date,
        weekdayName(d.weekday),
        d.target,
        d.produced,
        d.deficit,
        d.efficiency,
      ]),
    },
    {
      title: "Faixas críticas",
      sheet: "Faixas críticas",
      columns: [
        col("Faixa", "slot", 15),
        col("Dias com registro", "int", 16),
        col("Dias abaixo da meta", "int", 18),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Déficit", "int", 10),
        col("Eficiência", "pct", 11),
      ],
      rows: critical.slots.map((s) => [
        s.timeSlot,
        s.recordedDays,
        s.daysBelowTarget,
        s.target,
        s.produced,
        s.deficit,
        s.efficiency,
      ]),
    },
    {
      title: "Ocorrências críticas (dia e faixa)",
      sheet: "Ocorrências críticas",
      note:
        critical.totalOccurrences > critical.occurrences.length
          ? `As ${critical.occurrences.length} piores de ${critical.totalOccurrences} ocorrências.`
          : undefined,
      columns: [
        col("Data", "date"),
        col("Dia", "text", 6),
        col("Faixa", "slot", 15),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Déficit", "int", 10),
        col("Eficiência", "pct", 11),
      ],
      rows: critical.occurrences.map((o) => [
        o.date,
        weekdayName(o.weekday),
        o.timeSlot,
        o.target,
        o.produced,
        o.deficit,
        o.efficiency,
      ]),
    },
    {
      title: "Dia a dia",
      sheet: "Dia a dia",
      columns: [
        col("Data", "date"),
        col("Dia", "text", 6),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Saldo", "signed", 10),
        col("Eficiência", "pct", 11),
        col("Situação", "text", 16),
      ],
      rows: data.days.map((d) => [
        d.date,
        weekdayName(d.weekday),
        d.recorded ? d.target : null,
        d.recorded ? d.produced : null,
        d.recorded ? d.balance : null,
        d.efficiency,
        status(d.recorded, STATUS_STYLE[d.status].label),
      ]),
    },
    {
      title: "Por faixa de horário",
      sheet: "Por faixa",
      columns: [
        col("Faixa", "slot", 15),
        col("Dias com registro", "int", 16),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Saldo", "signed", 10),
        col("Eficiência", "pct", 11),
        col("Meta média", "decimal", 11),
        col("Realizado médio", "decimal", 15),
        col("Dias abaixo da meta", "int", 18),
        col("Dias zerados", "int", 12),
        col("Situação", "text", 16),
      ],
      rows: data.slots.map((s) => [
        s.timeSlot,
        s.recordedDays,
        s.target,
        s.produced,
        s.balance,
        s.efficiency,
        s.averageTarget,
        s.averageProduced,
        s.daysBelowTarget,
        s.zeroDays,
        status(s.recordedDays > 0, STATUS_STYLE[s.status].label),
      ]),
    },
    {
      title: "Semana a semana",
      sheet: "Semanas",
      columns: [
        col("Início", "date"),
        col("Fim", "date"),
        col("Dias com registro", "int", 16),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Eficiência", "pct", 11),
      ],
      rows: trend.weekly.map((w) => [
        w.start,
        w.end,
        w.recordedDays,
        w.target,
        w.produced,
        w.efficiency,
      ]),
    },
    {
      title: "Por dia da semana",
      sheet: "Dia da semana",
      columns: [
        col("Dia", "text", 8),
        col("Dias com registro", "int", 16),
        col("Meta", "int", 10),
        col("Realizado", "int", 10),
        col("Eficiência", "pct", 11),
      ],
      rows: trend.byWeekday.map((w) => [
        weekdayName(w.weekday),
        w.recordedDays,
        w.target,
        w.produced,
        w.efficiency,
      ]),
    },
  ];

  return tables;
}

/** Mapa dia × faixa (eficiência de cada faixa em cada dia com registro). Largo demais para o PDF. */
export function daySlotMapTable(data: PerformanceAnalysis): TableSpec {
  const slots = data.slots.map((s) => s.timeSlot);
  return {
    title: "Mapa dia × faixa",
    sheet: "Mapa dia x faixa",
    note: "Eficiência (% da meta) de cada faixa em cada dia com registro.",
    columns: [
      col("Data", "date"),
      col("Dia", "text", 6),
      ...slots.map((slot) => col(formatSlot(slot), "pct", 14)),
    ],
    rows: data.days
      .filter((d) => d.recorded)
      .map((d) => [
        d.date,
        weekdayName(d.weekday),
        ...slots.map((slot) => d.hours.find((h) => h.timeSlot === slot)?.efficiency ?? null),
      ]),
  };
}

/** Texto de uma célula, do mesmo jeito que a tela mostra ("—" quando não há valor). */
export function formatCell(value: CellValue, kind: ColumnKind): string {
  if (value === null) return "—";
  if (typeof value === "string") {
    if (kind === "date") return value.split("-").reverse().join("/");
    return kind === "slot" ? formatSlot(value) : value;
  }
  switch (kind) {
    case "decimal":
      return formatNumber(value, 1);
    case "signed":
      return formatSigned(value);
    case "pct":
      return formatPct(value);
    default:
      return formatNumber(value);
  }
}

// --- Excel ---

const EXCEL_FORMAT: Partial<Record<ColumnKind, string>> = {
  date: "dd/mm/yyyy",
  int: "#,##0",
  decimal: "#,##0.0",
  signed: "+#,##0;-#,##0;0",
  pct: "0.0%",
};

const HEADER_STYLE: CellObject = {
  fontWeight: "bold",
  textColor: "#ffffff",
  backgroundColor: "#047857",
};

/** 'AAAA-MM-DD' → Date à meia-noite UTC (a biblioteca grava a data sem fuso). */
function isoToUtcDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Célula com o valor cru: porcentagem vira fração (101,3% → 1,013) para o Excel calcular certo. */
export function excelCell(value: CellValue, kind: ColumnKind): CellObject | null {
  if (value === null) return null;
  if (typeof value === "string") {
    if (kind === "date") return { value: isoToUtcDate(value), type: Date, format: EXCEL_FORMAT.date };
    return { value: kind === "slot" ? formatSlot(value) : value, type: String };
  }
  return {
    value: kind === "pct" ? value / 100 : value,
    type: Number,
    format: EXCEL_FORMAT[kind],
  };
}

function tableSheet(table: TableSpec): Sheet<Blob> {
  const header: Row = table.columns.map((c) => ({ ...HEADER_STYLE, value: c.header }));
  const body: Row[] = table.rows.map((row) =>
    row.map((value, index) => excelCell(value, table.columns[index].kind)),
  );
  return {
    sheet: table.sheet,
    data: [header, ...body],
    columns: table.columns.map((c) => ({ width: c.width })),
    stickyRowsCount: 1,
  };
}

/** As abas do arquivo: resumo (com o filtro usado) e uma aba por tabela. */
export function excelSheets(data: PerformanceAnalysis, generatedAt: Date): Sheet<Blob>[] {
  const { filter } = data;
  const heading = reportHeading(data);
  const bold = (value: string): CellObject => ({ value, fontWeight: "bold" });

  const summary: Row[] = [
    [{ value: heading.title, fontWeight: "bold", fontSize: 14 }],
    [heading.subtitle],
    [`Gerado em ${generatedAt.toLocaleString("pt-BR")}`],
    [],
    [bold("Operador"), filter.operator],
    [bold("Produto"), filter.product],
    [bold("Etapa"), filter.stepTemplate],
    [bold("Variação"), filter.variationLabel],
    [bold("Período"), formatPeriod(filter.start, filter.end)],
    [],
    [
      { ...HEADER_STYLE, value: "Indicador" },
      { ...HEADER_STYLE, value: "Valor" },
    ],
    ...summaryRows(data).map(([label, value, kind]): Row => [label, excelCell(value, kind)]),
  ];

  return [
    { sheet: "Resumo", data: summary, columns: [{ width: 32 }, { width: 28 }] },
    ...[...analysisTables(data), daySlotMapTable(data)]
      .filter((table) => table.rows.length > 0)
      .map(tableSheet),
  ];
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Monta o .xlsx em memória (separado do download para poder ser testado fora do navegador). */
export async function buildAnalysisExcel(data: PerformanceAnalysis, generatedAt = new Date()) {
  // "universal" gera o arquivo em memória, sem Web Worker (mais simples de empacotar no Next).
  const { default: writeExcelFile } = await import("write-excel-file/universal");
  return writeExcelFile(excelSheets(data, generatedAt)).toBlob();
}

export async function exportAnalysisExcel(data: PerformanceAnalysis) {
  downloadBlob(await buildAnalysisExcel(data), exportFileName(data, "xlsx"));
}

// --- PDF ---

export interface ChartImage {
  title: string;
  subtitle: string;
  /** PNG em data URL. */
  image: string;
  /** Altura ÷ largura do gráfico. */
  ratio: number;
}

/** Os gráficos como estão na tela (mesma visão, dia e modo escolhidos), dentro de `container`. */
export function captureCharts(container: HTMLElement | null): ChartImage[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>("[data-export-chart]")).flatMap(
    (card) => {
      const canvas = card.querySelector("canvas");
      if (!canvas || canvas.width === 0 || canvas.height === 0) return [];
      return [
        {
          title: card.dataset.exportChart ?? "",
          subtitle: card.dataset.exportSubtitle ?? "",
          image: canvas.toDataURL("image/png"),
          ratio: canvas.height / canvas.width,
        },
      ];
    },
  );
}

/**
 * As fontes padrão do PDF só têm os caracteres latinos (acentos, ç, ·, ×). Travessões, setas e
 * afins viram equivalentes simples para não sair um símbolo estranho no lugar.
 */
export function pdfText(text: string): string {
  return text
    .replace(/[‒-―−]/g, "-")
    .replace(/[←-⇿]/g, "")
    .replace(/[^\u0000-ÿ]/g, "");
}

const STATUS_HEX = Object.fromEntries(
  Object.values(STATUS_STYLE).map((style) => [style.label, style.hex]),
);

const PAGE_MARGIN = 14;

export async function exportAnalysisPdf(data: PerformanceAnalysis, charts: ChartImage[]) {
  const doc = await buildAnalysisPdf(data, charts);
  doc.save(exportFileName(data, "pdf"));
}

/** Monta o PDF (separado do download para poder ser testado fora do navegador). */
export async function buildAnalysisPdf(
  data: PerformanceAnalysis,
  charts: ChartImage[],
  generatedAt = new Date(),
) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  // compress: comprime o conteúdo das páginas; sem isso os gráficos deixam o arquivo com vários MB.
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;
  let y = PAGE_MARGIN;

  /** Garante `height` mm livres na página; senão, começa outra. */
  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - PAGE_MARGIN) {
      doc.addPage();
      y = PAGE_MARGIN;
    }
  };
  const lastTableY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  const sectionTitle = (title: string, note?: string) => {
    ensureSpace(note ? 16 : 12);
    y += 4;
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(24, 24, 27);
    doc.text(pdfText(title), PAGE_MARGIN, y);
    y += 2;
    if (note) {
      doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(113, 113, 122);
      doc.text(pdfText(note), PAGE_MARGIN, y + 3);
      y += 4;
    }
    y += 2;
  };

  const isTextual = (kind: ColumnKind) => kind === "text" || kind === "slot" || kind === "date";

  const table = (head: string[], body: string[][], kinds: ColumnKind[]) => {
    autoTable(doc, {
      startY: y,
      head: [head.map(pdfText)],
      body: body.map((row) => row.map(pdfText)),
      margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
      styles: { fontSize: 8, cellPadding: 1.5 },
      headStyles: { fillColor: [4, 120, 87], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [244, 244, 245] },
      // Faixa e data nunca quebram em duas linhas ("07:12 - 08:00" inteiro numa linha).
      columnStyles: Object.fromEntries(
        kinds.map((kind, index) => [
          index,
          kind === "slot" || kind === "date" ? { cellWidth: "wrap" as const } : {},
        ]),
      ),
      didParseCell: (cell) => {
        // Título da coluna alinhado como os valores: números à direita, textos à esquerda.
        cell.cell.styles.halign = isTextual(kinds[cell.column.index]) ? "left" : "right";
        // A coluna "Situação" sai na cor do status, como na tela.
        const color = cell.section === "body" ? STATUS_HEX[String(cell.cell.raw)] : undefined;
        if (color) {
          cell.cell.styles.textColor = color;
          cell.cell.styles.fontStyle = "bold";
        }
      },
    });
    y = lastTableY() + 4;
  };

  // Cabeçalho
  const heading = reportHeading(data);
  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor(24, 24, 27);
  doc.text(pdfText(heading.title), PAGE_MARGIN, y + 4);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(82, 82, 91);
  doc.text(pdfText(heading.subtitle), PAGE_MARGIN, y + 10);
  doc.setFontSize(8).setTextColor(113, 113, 122);
  doc.text(`Gerado em ${generatedAt.toLocaleString("pt-BR")}`, PAGE_MARGIN, y + 15);
  y += 20;

  // Análise geral
  sectionTitle("Análise geral");
  const summary = summaryRows(data);
  table(
    ["Indicador", "Valor"],
    summary.map(([label, value, kind]) => [label, formatCell(value, kind)]),
    ["text", "text"],
  );

  // Gráficos (como estão na tela)
  if (charts.length > 0) {
    // O título da seção vai junto com o primeiro gráfico (nunca sozinho no pé da página).
    ensureSpace(12 + 10 + contentWidth * charts[0].ratio);
    sectionTitle("Gráficos");
    for (const chart of charts) {
      const height = contentWidth * chart.ratio;
      ensureSpace(height + 12);
      doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(24, 24, 27);
      doc.text(pdfText(chart.title), PAGE_MARGIN, y + 4);
      if (chart.subtitle) {
        doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(113, 113, 122);
        doc.text(pdfText(chart.subtitle), PAGE_MARGIN, y + 8);
      }
      y += 10;
      doc.addImage(chart.image, "PNG", PAGE_MARGIN, y, contentWidth, height, undefined, "FAST");
      y += height + 6;
    }
  }

  // Tabelas detalhadas
  for (const spec of analysisTables(data)) {
    sectionTitle(spec.title, spec.note);
    if (spec.rows.length === 0) {
      doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(113, 113, 122);
      doc.text("Nenhum item no período.", PAGE_MARGIN, y + 3);
      y += 8;
      continue;
    }
    table(
      spec.columns.map((c) => c.header),
      spec.rows.map((row) => row.map((value, index) => formatCell(value, spec.columns[index].kind))),
      spec.columns.map((c) => c.kind),
    );
  }

  // Rodapé com numeração em todas as páginas
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(161, 161, 170);
    doc.text(pdfText(`${heading.title} · página ${page} de ${pages}`), PAGE_MARGIN, pageHeight - 7);
  }

  return doc;
}
