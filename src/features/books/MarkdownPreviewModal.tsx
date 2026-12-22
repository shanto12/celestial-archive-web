import { useEffect, useState } from "react";
import { Check, Code2, Copy, Download, Eye, X } from "lucide-react";
import type { BookBlueprint } from "../../types/data";
import { MarkdownContent } from "../essays/MarkdownContent";

interface MarkdownPreviewModalProps {
  book: BookBlueprint;
  onClose: () => void;
  onCopy: () => void;
  onDownload: () => void;
  copied: boolean;
}

export function MarkdownPreviewModal({
  book,
  onClose,
  onCopy,
  onDownload,
  copied,
}: MarkdownPreviewModalProps) {
  const [viewMode, setViewMode] = useState<"rendered" | "raw">("rendered");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const filename =
    book.markdown_path.split("/").pop() || `${book.slug}.md`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${book.title} markdown preview`}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close markdown preview"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
      />

      {/* Modal Panel */}
      <div
        className="relative z-10 flex flex-col w-full max-w-5xl max-h-[90vh] rounded-2xl border overflow-hidden shadow-2xl animate-fade-rise"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-strong)",
        }}
      >
        {/* Header Toolbar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="min-w-0">
            <div
              className="font-mono-code text-[10px] uppercase tracking-[0.18em]"
              style={{ color: "var(--accent-brass)" }}
            >
              Full Blueprint · {filename}
            </div>
            <h2
              className="font-display text-xl font-semibold truncate"
              style={{ color: "var(--ink-primary)" }}
            >
              {book.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Rendered / Raw Toggle */}
            <div
              className="inline-flex rounded-lg border p-0.5"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode("rendered")}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono-code text-[10px] uppercase cursor-pointer"
                style={{
                  backgroundColor:
                    viewMode === "rendered"
                      ? "var(--bg-surface-elevated)"
                      : "transparent",
                  color:
                    viewMode === "rendered"
                      ? "var(--accent-brass)"
                      : "var(--ink-muted)",
                }}
              >
                <Eye className="h-3 w-3" />
                Rendered
              </button>
              <button
                type="button"
                onClick={() => setViewMode("raw")}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono-code text-[10px] uppercase cursor-pointer"
                style={{
                  backgroundColor:
                    viewMode === "raw"
                      ? "var(--bg-surface-elevated)"
                      : "transparent",
                  color:
                    viewMode === "raw"
                      ? "var(--accent-brass)"
                      : "var(--ink-muted)",
                }}
              >
                <Code2 className="h-3 w-3" />
                Raw .md
              </button>
            </div>

            <button
              type="button"
              onClick={onCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-code text-[11px] cursor-pointer transition-colors hover:brightness-110"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-elevated)",
                color: copied ? "var(--accent-celadon)" : "var(--ink-primary)",
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>

            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-code text-[11px] cursor-pointer transition-colors hover:brightness-110"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <Download className="h-3.5 w-3.5" />
              .md
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors hover:bg-[var(--bg-surface-elevated)]"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-secondary)",
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1 px-6 sm:px-10 py-8">
          {viewMode === "rendered" ? (
            <div className="max-w-3xl mx-auto">
              <MarkdownContent markdown={book.markdown_content} />
            </div>
          ) : (
            <pre
              className="font-mono-code text-xs leading-relaxed whitespace-pre-wrap break-words rounded-lg border p-5"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--ink-secondary)",
              }}
            >
              {book.markdown_content}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
