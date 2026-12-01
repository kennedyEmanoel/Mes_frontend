import { describe, expect, it } from "vitest";
import type { PerformanceAnalysis } from "../../../lib/performance";
import {
  analysisTables,
  buildAnalysisExcel,
  buildAnalysisPdf,
  daySlotMapTable,
  excelCell,
  excelSheets,
  exportFileName,
  formatCell,
  pdfText,
  reportHeading,
  summaryRows,
} from "./exportAnalysis";

const B1 = "07:12 - 08:00";
const B2 = "08:00 - 09:00";

const DATA: PerformanceAnalysis = {
  filter: {
    operatorId: 1,
    operator: "OPERADOR 3",
    productId: 2,
    product: "Produto 1",
    stepTemplateId: 3,
    stepTemplate: "Etapa 2",
    variation: "all",
    variationLabel: "Todas as variações",
    start: "2026-11-03",
    end: "2026-11-09",
    periodDays: 7,
  },
  overall: {
    totalProduced: 61,
    totalTarget: 72,
    balance: -11,
    overallEfficiency: 84.72,
    status: "near-target",
    averageDailyEfficiency: 84.72,
    daysOnTarget: 0,
    daysWithEfficiency: 1,
    percentDaysOnTarget: 0,
    periodDays: 7,
    workdaysInPeriod: 5,
    recordedDays: 1,
    workdaysWithoutRecords: 4,
    recordedSlots: 2,
    hourlyTarget: { average: 36, min: 32, max: 40 },
    bestDay: { date: "2026-11-03", efficiency: 84.72 },
    worstDay: { date: "2026-11-03", efficiency: 84.72 },
    bestSlot: { timeSlot: B2, efficiency: 102.5 },
    worstSlot: { timeSlot: B1, efficiency: 62.5 },
    consistency: {
      level: "insufficient",
      standardDeviation: null,
      coefficientOfVariation: null,
      consideredDays: 1,
    },
  },
  days: [
    {
      date: "2026-11-03",
      weekday: 2,
      recorded: true,
      target: 72,
      produced: 61,
      balance: -11,
      efficiency: 84.72,
      status: "near-target",
      hours: [
        { timeSlot: B1, recorded: true, target: 32, produced: 20, balance: -12, efficiency: 62.5 },
        { timeSlot: B2, recorded: true, target: 40, produced: 41, balance: 1, efficiency: 102.5 },
      ],
    },
    {
      date: "2026-11-04",
      weekday: 3,
      recorded: false,
      target: 0,
      produced: 0,
      balance: 0,
      efficiency: null,
      status: "no-data",
      hours: [],
    },
  ],
  slots: [
    {
      timeSlot: B1,
      recordedDays: 1,
      target: 32,
      produced: 20,
      balance: -12,
      efficiency: 62.5,
      averageTarget: 32,
      averageProduced: 20,
      daysBelowTarget: 1,
      zeroDays: 0,
      status: "critical",
    },
    {
      timeSlot: B2,
      recordedDays: 1,
      target: 40,
      produced: 41,
      balance: 1,
      efficiency: 102.5,
      averageTarget: 40,
      averageProduced: 41,
      daysBelowTarget: 0,
      zeroDays: 0,
      status: "on-target",
    },
  ],
  critical: {
    threshold: 80,
    days: [],
    totalDays: 0,
    slots: [
      {
        timeSlot: B1,
        recordedDays: 1,
        daysBelowTarget: 1,
        target: 32,
        produced: 20,
        deficit: 12,
        efficiency: 62.5,
        deviation: -17.5,
      },
    ],
    occurrences: [
      {
        date: "2026-11-03",
        weekday: 2,
        timeSlot: B1,
        target: 32,
        produced: 20,
        deficit: 12,
        efficiency: 62.5,
        deviation: -17.5,
      },
    ],
    totalOccurrences: 3,
  },
  trend: {
    movingAverage: [],
    line: [],
    direction: "insufficient",
    slopePerDay: null,
    periodChange: null,
    r2: null,
    weekly: [],
    byWeekday: [],
  },
};

describe("exportação da análise", () => {
  it("monta o nome do arquivo sem acentos nem espaços", () => {
    expect(exportFileName(DATA, "xlsx")).toBe(
      "analise-operador-3-produto-1-2026-11-03-a-2026-11-09.xlsx",
    );
    expect(exportFileName(DATA, "pdf")).toMatch(/\.pdf$/);
  });

  it("usa o mesmo cabeçalho da tela (sem a variação quando são todas)", () => {
    expect(reportHeading(DATA)).toEqual({
      title: "Análise de desempenho — OPERADOR 3",
      subtitle: "Etapa 2 · Produto 1 · 03/11/2026 a 09/11/2026 (7 dias)",
    });
  });

  it("no Excel, porcentagem vira fração com formato de %, data vira data e vazio fica vazio", () => {
    expect(excelCell(84.72, "pct")).toEqual({ value: 0.8472, type: Number, format: "0.0%" });
    expect(excelCell(-11, "signed")).toMatchObject({ value: -11, format: "+#,##0;-#,##0;0" });
    expect(excelCell("2026-11-03", "date")).toEqual({
      value: new Date(Date.UTC(2026, 10, 3)),
      type: Date,
      format: "dd/mm/yyyy",
    });
    expect(excelCell(B1, "slot")).toEqual({ value: "07:12 – 08:00", type: String });
    expect(excelCell(null, "int")).toBeNull();
  });

  it("gera o resumo e uma aba por tabela com dados, com cabeçalho e nomes que o Excel aceita", () => {
    const sheets = excelSheets(DATA, new Date(2026, 10, 30, 10, 0));
    const names = sheets.map((s) => s.sheet);

    expect(names).toEqual([
      "Resumo",
      "Faixas críticas",
      "Ocorrências críticas",
      "Dia a dia",
      "Por faixa",
      "Mapa dia x faixa",
    ]);
    expect(names.every((name) => name!.length <= 31)).toBe(true);
    const diaADia = sheets.find((s) => s.sheet === "Dia a dia")!;
    expect(diaADia.data[0].map((cell) => (cell as { value: string }).value)).toEqual([
      "Data",
      "Dia",
      "Meta",
      "Realizado",
      "Saldo",
      "Eficiência",
      "Situação",
    ]);
    expect(diaADia.stickyRowsCount).toBe(1);
  });

  it("o resumo traz os indicadores com o valor cru e a situação por extenso", () => {
    const rows = summaryRows(DATA);
    expect(rows).toContainEqual(["Eficiência geral", 84.72, "pct"]);
    expect(rows).toContainEqual(["Situação", "Próximo da meta", "text"]);
    expect(rows).toContainEqual(["Pior faixa", "07:12 – 08:00 (62,5%)", "text"]);
  });

  it("o mapa dia × faixa só tem os dias com registro, uma coluna por faixa", () => {
    const map = daySlotMapTable(DATA);
    expect(map.columns.map((c) => c.header)).toEqual(["Data", "Dia", "07:12 – 08:00", "08:00 – 09:00"]);
    expect(map.rows).toEqual([["2026-11-03", "ter", 62.5, 102.5]]);
  });

  it("avisa quando a lista de ocorrências críticas mostra só as piores", () => {
    const occurrences = analysisTables(DATA).find((t) => t.sheet === "Ocorrências críticas")!;
    expect(occurrences.note).toBe("As 1 piores de 3 ocorrências.");
  });

  it("formata células do PDF como na tela", () => {
    expect(formatCell(null, "pct")).toBe("—");
    expect(formatCell(84.72, "pct")).toBe("84,7%");
    expect(formatCell("2026-11-03", "date")).toBe("03/11/2026");
    expect(formatCell(1, "signed")).toBe("+1");
    expect(formatCell(1234, "int")).toBe("1.234");
  });

  it("gera um .xlsx de verdade (arquivo Office é um zip, começa com PK)", async () => {
    const blob = await buildAnalysisExcel(DATA);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe("PK");
    expect(bytes.length).toBeGreaterThan(1000);
  });

  it("gera um PDF de verdade (o texto vai comprimido; o conteúdo das tabelas é testado acima)", async () => {
    const doc = await buildAnalysisPdf(DATA, []);
    const pdf = doc.output();
    expect(pdf.startsWith("%PDF")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });

  it("troca no PDF os símbolos que as fontes padrão não têm", () => {
    expect(pdfText("Análise — OPERADOR · 07:12 – 08:00 ↗ ×")).toBe(
      "Análise - OPERADOR · 07:12 - 08:00  ×",
    );
  });
});
