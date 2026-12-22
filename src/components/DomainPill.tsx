import {
  DOMAIN_ACCENTS,
  DOMAIN_SHORT_LABELS,
  type DomainId,
} from "../types/data";

interface DomainPillProps {
  domainId: DomainId | "cross-domain";
  className?: string;
}

export function DomainPill({ domainId, className = "" }: DomainPillProps) {
  const accent = DOMAIN_ACCENTS[domainId] || "#C9A45C";
  const label = DOMAIN_SHORT_LABELS[domainId] || domainId;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${className}`}
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--bg-surface-subtle)",
        color: "var(--ink-secondary)",
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: accent }}
      />
      {label}
    </span>
  );
}
