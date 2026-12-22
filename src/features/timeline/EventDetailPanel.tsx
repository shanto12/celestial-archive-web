import { useEffect } from "react";
import { ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { type TimelineEra, type TimelineEvent } from "../../types/data";
import { DomainPill } from "../../components/DomainPill";
import { CitationChip, EntityChip } from "../../components/CitationChip";

interface EventDetailPanelProps {
  event: TimelineEvent;
  era: TimelineEra | undefined;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function EventDetailPanel({
  event,
  era,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
}: EventDetailPanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onPrev();
      if (e.key === "ArrowRight" && hasNext) onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close event detail backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      <aside
        aria-label="Timeline Event Detail"
        className="relative z-10 flex h-full w-[min(460px,100vw)] flex-col border-l"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-drawer)",
        }}
      >
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <DomainPill domainId={event.domain_id} />
              <span
                className="rounded border px-2 py-0.5 font-mono-code text-[10px]"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                {event.date_label}
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold leading-snug">
              {event.title}
            </h2>
            <div
              className="flex items-center gap-1.5 font-mono-code text-[10px]"
              style={{ color: "var(--ink-muted)" }}
            >
              <Clock className="h-3 w-3" />
              <span>{era?.label ?? event.era_bucket}</span>
              <span>·</span>
              <span>{event.id}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="rounded-lg border p-1.5 cursor-pointer"
            style={{
              borderColor: "var(--border-hairline)",
              color: "var(--ink-secondary)",
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <div
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-secondary)",
            }}
          >
            <span className="font-mono-code text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
              Tradition
            </span>
            <span className="font-medium" style={{ color: "var(--ink-primary)" }}>
              {event.tradition}
            </span>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: "var(--ink-primary)" }}>
            {event.description}
          </p>

          {event.source_ids.length > 0 && (
            <div className="space-y-2">
              <h3
                className="font-mono-code text-[10px] uppercase tracking-widest"
                style={{ color: "var(--accent-brass)" }}
              >
                Attributed Sources ({event.source_ids.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {event.source_ids.map((sid) => (
                  <CitationChip key={sid} sourceId={sid} showId />
                ))}
              </div>
            </div>
          )}

          {event.entity_ids.length > 0 && (
            <div className="space-y-2">
              <h3
                className="font-mono-code text-[10px] uppercase tracking-widest"
                style={{ color: "var(--accent-celestial)" }}
              >
                Linked Entities ({event.entity_ids.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {event.entity_ids.map((eid) => (
                  <EntityChip key={eid} entityId={eid} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Prev / Next chronological navigation */}
        <div
          className="flex items-center justify-between border-t px-5 py-3"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrev}
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          <span className="font-mono-code text-[10px]" style={{ color: "var(--ink-muted)" }}>
            ← / → keys
          </span>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
}
