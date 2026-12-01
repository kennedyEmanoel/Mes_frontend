"use client";

import { RefObject, useState } from "react";
import type { PerformanceAnalysis } from "../../../lib/performance";

type ExportFormat = "xlsx" | "pdf";

const BUTTON_CLASS =
  "inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-60";

function DownloadIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

/**
 * Exporta a análise que está na tela. O PDF leva os gráficos como aparecem agora (dia, modo e
 * visão escolhidos), procurados dentro de `chartsRef`.
 */
export function ExportButtons({
  data,
  chartsRef,
  disabled,
}: {
  data: PerformanceAnalysis;
  chartsRef: RefObject<HTMLElement | null>;
  disabled: boolean;
}) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(format: ExportFormat) {
    setBusy(format);
    setError(null);
    try {
      // O código da exportação (e as bibliotecas) só é baixado quando alguém clica.
      const exporter = await import("./exportAnalysis");
      if (format === "xlsx") {
        await exporter.exportAnalysisExcel(data);
      } else {
        await exporter.exportAnalysisPdf(data, exporter.captureCharts(chartsRef.current));
      }
    } catch {
      setError("Não foi possível gerar o arquivo. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => run("xlsx")}
          disabled={disabled || busy !== null}
          className={BUTTON_CLASS}
        >
          <DownloadIcon />
          {busy === "xlsx" ? "Gerando..." : "Excel"}
        </button>
        <button
          type="button"
          onClick={() => run("pdf")}
          disabled={disabled || busy !== null}
          className={BUTTON_CLASS}
        >
          <DownloadIcon />
          {busy === "pdf" ? "Gerando..." : "PDF"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
