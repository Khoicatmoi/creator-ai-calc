"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";
import { triggerCsvDownload } from "@/lib/export-utils";

interface QuoteExportActionsProps {
  contextId: string;
  getMarkdown: () => string;
  getText: () => string;
  getCsv: () => string;
  csvFilename: string;
}

type CopiedKind = "md" | "text" | null;

export default function QuoteExportActions({
  contextId,
  getMarkdown,
  getText,
  getCsv,
  csvFilename,
}: QuoteExportActionsProps) {
  const [copied, setCopied] = useState<CopiedKind>(null);

  const copyContent = async (kind: "md" | "text") => {
    const content = kind === "md" ? getMarkdown() : getText();
    try {
      await navigator.clipboard.writeText(content);
      setCopied(kind);
      window.setTimeout(() => setCopied((prev) => (prev === kind ? null : prev)), 2000);
    } catch {
      // Fallback for browsers without clipboard permission
      const ta = document.createElement("textarea");
      ta.value = content;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        document.execCommand("copy");
        setCopied(kind);
        window.setTimeout(() => setCopied((prev) => (prev === kind ? null : prev)), 2000);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleExportCsv = () => {
    triggerCsvDownload(csvFilename, getCsv());
  };

  return (
    <div
      data-copy-quote={contextId}
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Share or export pricing quote"
    >
      <button
        type="button"
        data-copy-quote-md={contextId}
        onClick={() => copyContent("md")}
        aria-label="Copy quote as Markdown"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-500/50 hover:text-emerald-300 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
      >
        {copied === "md" ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {copied === "md" ? "Copied MD" : "Copy Markdown"}
      </button>

      <button
        type="button"
        data-copy-quote-text={contextId}
        onClick={() => copyContent("text")}
        aria-label="Copy quote as plain text"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-500/50 hover:text-emerald-300 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
      >
        {copied === "text" ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        ) : (
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {copied === "text" ? "Copied Text" : "Copy Text"}
      </button>

      <button
        type="button"
        data-export-csv={contextId}
        onClick={handleExportCsv}
        aria-label="Export pricing quote to CSV"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-500/50 hover:text-emerald-300 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Export CSV
      </button>
    </div>
  );
}
