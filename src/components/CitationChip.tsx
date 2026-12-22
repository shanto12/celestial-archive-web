import { BookOpen, Sparkles } from "lucide-react";
import { useData } from "../context/DataContext";

interface CitationChipProps {
  sourceId: string;
  label?: string;
  showId?: boolean;
  className?: string;
}

export function CitationChip({
  sourceId,
  label,
  showId = false,
  className = "",
}: CitationChipProps) {
  const { resolveSource, openSource } = useData();
  const resolved = resolveSource(sourceId);

  const displayLabel =
    label ||
    (resolved
      ? resolved.title.length > 44
        ? `${resolved.title.slice(0, 42)}…`
        : resolved.title
      : sourceId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openSource(sourceId);
      }}
      title={
        resolved
          ? `${resolved.title} (${resolved.year_or_span || resolved.type}) — Click to inspect source`
          : `Inspect source ${sourceId}`
      }
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-left text-xs transition-colors cursor-pointer hover:brightness-110 ${className}`}
      style={{
        borderColor: "color-mix(in srgb, var(--accent-brass) 32%, transparent)",
        backgroundColor: "var(--accent-brass-soft)",
        color: "var(--ink-primary)",
      }}
    >
      <BookOpen
        className="h-3 w-3 shrink-0"
        style={{ color: "var(--accent-brass)" }}
      />
      <span className="truncate max-w-[240px]">{displayLabel}</span>
      {resolved?.priority_tier === "S" && (
        <span
          className="font-mono-code text-[10px] font-semibold"
          style={{ color: "var(--accent-brass)" }}
        >
          S
        </span>
      )}
      {showId && resolved && (
        <span
          className="font-mono-code text-[10px] opacity-70 hidden sm:inline"
          style={{ color: "var(--ink-muted)" }}
        >
          {resolved.id}
        </span>
      )}
    </button>
  );
}

interface EntityChipProps {
  entityId: string;
  label?: string;
  className?: string;
}

export function EntityChip({
  entityId,
  label,
  className = "",
}: EntityChipProps) {
  const { resolveEntity, openEntity } = useData();
  const resolved = resolveEntity(entityId);
  const displayLabel = label || resolved?.name || entityId;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openEntity(entityId);
      }}
      title={
        resolved
          ? `${resolved.name} (${resolved.entity_type.replace(/_/g, " ")}) — Open entity dossier`
          : `Inspect entity ${entityId}`
      }
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-left text-xs transition-colors cursor-pointer hover:brightness-110 ${className}`}
      style={{
        borderColor: "color-mix(in srgb, var(--accent-celestial) 36%, transparent)",
        backgroundColor: "var(--accent-celestial-soft)",
        color: "var(--ink-primary)",
      }}
    >
      <Sparkles
        className="h-3 w-3 shrink-0"
        style={{ color: "var(--accent-celestial)" }}
      />
      <span className="truncate max-w-[200px]">{displayLabel}</span>
    </button>
  );
}
