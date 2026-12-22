import { CONVERGENCE_TIER_META, type ConvergenceTier } from "../types/data";

interface ConvergenceBadgeProps {
  tier: ConvergenceTier;
  compact?: boolean;
  className?: string;
}

const TIER_STYLES: Record<
  ConvergenceTier,
  { bg: string; color: string; border: string }
> = {
  1: {
    bg: "var(--accent-celadon-soft)",
    color: "var(--accent-celadon)",
    border: "color-mix(in srgb, var(--accent-celadon) 38%, transparent)",
  },
  2: {
    bg: "var(--accent-brass-soft)",
    color: "var(--accent-brass)",
    border: "color-mix(in srgb, var(--accent-brass) 38%, transparent)",
  },
  3: {
    bg: "var(--accent-celestial-soft)",
    color: "var(--accent-celestial)",
    border: "color-mix(in srgb, var(--accent-celestial) 38%, transparent)",
  },
  4: {
    bg: "var(--accent-terracotta-soft)",
    color: "var(--accent-terracotta)",
    border: "color-mix(in srgb, var(--accent-terracotta) 38%, transparent)",
  },
};

export function ConvergenceBadge({
  tier,
  compact = false,
  className = "",
}: ConvergenceBadgeProps) {
  const meta = CONVERGENCE_TIER_META[tier];
  const style = TIER_STYLES[tier];

  return (
    <span
      title={`${meta.label}: ${meta.description}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-medium tracking-tight whitespace-nowrap ${className}`}
      style={{
        backgroundColor: style.bg,
        color: style.color,
        borderColor: style.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: style.color }}
      />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
