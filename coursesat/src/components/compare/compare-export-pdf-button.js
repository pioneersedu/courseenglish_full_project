"use client";

import { useCallback, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import { useClientAuth } from "@/hooks/use-client-auth";
import { downloadComparePdf } from "@/lib/compare-pdf";

export default function CompareExportPdfButton({ items, rows, className = "" }) {
  const { direction, language, t } = useLocale();
  const { currency } = useCurrency();
  const { ready, role } = useClientAuth();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const loc = useCallback(
    (key, fallback = "") => t(`pages.student.compare.${key}`, fallback),
    [t],
  );

  if (!ready || role !== "counsellor" || !items?.length) {
    return null;
  }

  const handleExport = async () => {
    setExporting(true);
    setError("");

    try {
      const stamp = new Date().toISOString().slice(0, 10);
      await downloadComparePdf({
        items,
        rows,
        heading: loc("page_heading", "Compare"),
        sectionLabel: loc("institutes_section", "Compare institutes"),
        language,
        direction,
        currency,
        filename: `compare-${stamp}.pdf`,
      });
    } catch (err) {
      setError(err?.message || loc("export_pdf_error", "Failed to export PDF."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleExport}
        disabled={exporting}
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0070CD] px-8 py-3 text-[15px] font-semibold text-white transition hover:bg-[#005fa8] disabled:opacity-60"
      >
        {exporting ? loc("exporting_pdf", "Exporting...") : loc("export_pdf", "Export PDF")}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
