import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Filter,
  FlaskConical,
  HelpCircle,
  Radar,
  Scale,
  ShieldAlert,
  Sparkles,
  Telescope,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { ConvergenceBadge } from "../../components/ConvergenceBadge";
import { LoadingState } from "../../components/LoadingState";
import { MarkdownContent, renderInlineMarkdown } from "../essays/MarkdownContent";
import type { FutureScenario, PlausibilityRating } from "../../types/data";

const PLAUSIBILITY_ORDER: PlausibilityRating[] = [
  "High",
  "Moderate",
  "Low",
  "Speculative / Unfalsifiable",
  "Unsupported / Debunked",
];

const PLAUSIBILITY_STYLES: Record<
  PlausibilityRating,
  {
    color: string;
    bg: string;
    border: string;
    shortLabel: string;
    icon: typeof CheckCircle2;
  }
> = {
  High: {
    color: "var(--accent-celadon)",
    bg: "var(--accent-celadon-soft)",
    border: "color-mix(in srgb, var(--accent-celadon) 42%, transparent)",
    shortLabel: "High Plausibility",
    icon: CheckCircle2,
  },
  Moderate: {
    color: "var(--accent-brass)",
    bg: "var(--accent-brass-soft)",
    border: "color-mix(in srgb, var(--accent-brass) 42%, transparent)",
    shortLabel: "Moderate Plausibility",
    icon: Scale,
  },
  Low: {
    color: "var(--accent-celestial)",
    bg: "var(--accent-celestial-soft)",
    border: "color-mix(in srgb, var(--accent-celestial) 42%, transparent)",
    shortLabel: "Low Plausibility",
    icon: AlertTriangle,
  },
  "Speculative / Unfalsifiable": {
    color: "#A78BFA",
    bg: "rgba(167, 139, 250, 0.14)",
    border: "rgba(167, 139, 250, 0.4)",
    shortLabel: "Speculative / Unfalsifiable",
    icon: HelpCircle,
  },
  "Unsupported / Debunked": {
    color: "var(--accent-terracotta)",
    bg: "var(--accent-terracotta-soft)",
    border: "color-mix(in srgb, var(--accent-terracotta) 44%, transparent)",
    shortLabel: "Unsupported / Debunked",
    icon: ShieldAlert,
  },
};

function PlausibilityBadge({ rating }: { rating: PlausibilityRating }) {
  const meta = PLAUSIBILITY_STYLES[rating] || PLAUSIBILITY_STYLES.Moderate;
  const Icon = meta.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-semibold tracking-tight whitespace-nowrap"
      style={{
        backgroundColor: meta.bg,
        color: meta.color,
        borderColor: meta.border,
      }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {rating}
    </span>
  );
}

function ScenarioCard({
  scenario,
  index,
}: {
  scenario: FutureScenario;
  index: number;
}) {
  const pStyle =
    PLAUSIBILITY_STYLES[scenario.plausibility_rating] ||
    PLAUSIBILITY_STYLES.Moderate;

  return (
    <article
      id={scenario.slug}
      className="archive-card relative overflow-hidden p-5 sm:p-7 space-y-6"
    >
      {/* Top Plausibility Accent Hairline */}
      <div
        className="absolute top-0 inset-x-0 h-[3px]"
        style={{ backgroundColor: pStyle.color }}
      />

      {/* Card Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono-code text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--accent-brass)" }}
            >
              Scenario {String(index + 1).padStart(2, "0")}
            </span>
            <span className="opacity-35">·</span>
            <span
              className="rounded-md border px-2 py-0.5 font-mono-code text-[11px]"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-secondary)",
              }}
            >
              {scenario.category}
            </span>
            <span
              className="inline-flex items-center gap-1 font-mono-code text-[11px]"
              style={{ color: "var(--ink-muted)" }}
            >
              <Clock className="h-3 w-3" />
              {scenario.time_horizon}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ConvergenceBadge tier={scenario.convergence_tier} compact />
            <PlausibilityBadge rating={scenario.plausibility_rating} />
          </div>
        </div>

        <h2
          className="font-display text-2xl sm:text-3xl font-semibold leading-snug"
          style={{ color: "var(--ink-primary)" }}
        >
          {scenario.question}
        </h2>
      </header>

      {/* Side-by-Side Comparison: Esoteric / Fringe Framing vs. Scientific / Empirical Reality */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          className="rounded-lg border p-4 sm:p-5 space-y-2.5"
          style={{
            borderColor:
              "color-mix(in srgb, var(--accent-terracotta) 26%, var(--border-hairline))",
            backgroundColor: "var(--bg-surface-subtle)",
          }}
        >
          <div
            className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.14em] font-semibold"
            style={{ color: "var(--accent-terracotta)" }}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            Esoteric / Fringe Framing
          </div>
          <p
            className="text-sm leading-relaxed"
            style={{ color: "var(--ink-secondary)" }}
          >
            {renderInlineMarkdown(
              scenario.esoteric_or_fringe_framing,
              `${scenario.id}-eso`
            )}
          </p>
        </div>

        <div
          className="rounded-lg border p-4 sm:p-5 space-y-2.5"
          style={{
            borderColor:
              "color-mix(in srgb, var(--accent-celadon) 28%, var(--border-hairline))",
            backgroundColor: "var(--bg-surface-subtle)",
          }}
        >
          <div
            className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.14em] font-semibold"
            style={{ color: "var(--accent-celadon)" }}
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            Scientific / Empirical Reality
          </div>
          <p
            className="text-sm leading-relaxed"
            style={{ color: "var(--ink-secondary)" }}
          >
            {renderInlineMarkdown(
              scenario.scientific_or_empirical_reality,
              `${scenario.id}-sci`
            )}
          </p>
        </div>
      </div>

      {/* Highlighted Best Estimate Callout */}
      <div
        className="rounded-lg border p-4 sm:p-5 space-y-2"
        style={{
          borderColor: "var(--border-strong)",
          backgroundColor: "var(--accent-brass-soft)",
        }}
      >
        <div
          className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.15em] font-semibold"
          style={{ color: "var(--accent-brass)" }}
        >
          <Compass className="h-3.5 w-3.5 shrink-0" />
          Grounded Best Estimate
        </div>
        <p
          className="text-sm sm:text-[15px] leading-relaxed"
          style={{ color: "var(--ink-primary)" }}
        >
          {renderInlineMarkdown(scenario.best_estimate, `${scenario.id}-est`)}
        </p>
      </div>

      {/* Key Signposts to Watch */}
      <div
        className="rounded-lg border p-4 space-y-2.5"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--bg-surface-subtle)",
        }}
      >
        <div
          className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.14em]"
          style={{ color: "var(--accent-celestial)" }}
        >
          <Radar className="h-3.5 w-3.5 shrink-0" />
          Key Signposts to Watch ({scenario.key_signposts_to_watch.length})
        </div>
        <ul className="space-y-2">
          {scenario.key_signposts_to_watch.map((signpost, i) => (
            <li
              key={`${scenario.id}-sp-${i}`}
              className="flex items-start gap-2.5 text-sm leading-relaxed"
              style={{ color: "var(--ink-secondary)" }}
            >
              <CheckCircle2
                className="h-4 w-4 mt-0.5 shrink-0"
                style={{ color: "var(--accent-celestial)" }}
              />
              <span>
                {renderInlineMarkdown(signpost, `${scenario.id}-sp-${i}`)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Citations & Entities Footer */}
      <footer
        className="border-t pt-4 space-y-3"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <div
              className="font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--accent-brass)" }}
            >
              Primary &amp; Supporting Sources (
              {scenario.supporting_source_ids.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scenario.supporting_source_ids.map((sid) => (
                <CitationChip key={sid} sourceId={sid} />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div
              className="font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--accent-celadon)" }}
            >
              Skeptical &amp; Empirical Counter-Sources (
              {scenario.skeptical_source_ids.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scenario.skeptical_source_ids.map((sid) => (
                <CitationChip key={sid} sourceId={sid} />
              ))}
            </div>
          </div>
        </div>

        {scenario.related_entity_ids.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div
              className="font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--accent-celestial)" }}
            >
              Related Entities ({scenario.related_entity_ids.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scenario.related_entity_ids.map((eid) => (
                <EntityChip key={eid} entityId={eid} />
              ))}
            </div>
          </div>
        )}
      </footer>
    </article>
  );
}

export function FuturePage() {
  const {
    futureScenarios,
    loadFutureScenarios,
    loadCatalog,
    loadEntities,
  } = useData();

  const [selectedPlausibility, setSelectedPlausibility] = useState<
    PlausibilityRating | "All"
  >("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  useEffect(() => {
    void loadFutureScenarios();
    void loadCatalog();
    void loadEntities();
  }, [loadFutureScenarios, loadCatalog, loadEntities]);

  const categories = useMemo(() => {
    if (!futureScenarios) return [];
    return Array.from(
      new Set(futureScenarios.scenarios.map((s) => s.category))
    ).sort();
  }, [futureScenarios]);

  const plausibilityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!futureScenarios) return counts;
    for (const s of futureScenarios.scenarios) {
      counts[s.plausibility_rating] = (counts[s.plausibility_rating] || 0) + 1;
    }
    return counts;
  }, [futureScenarios]);

  const filteredScenarios = useMemo(() => {
    if (!futureScenarios) return [];
    return futureScenarios.scenarios.filter((s) => {
      if (
        selectedPlausibility !== "All" &&
        s.plausibility_rating !== selectedPlausibility
      ) {
        return false;
      }
      if (selectedCategory !== "All" && s.category !== selectedCategory) {
        return false;
      }
      return true;
    });
  }, [futureScenarios, selectedPlausibility, selectedCategory]);

  if (!futureScenarios) {
    return <LoadingState label="Loading Future Scenarios Observatory…" />;
  }

  const hasActiveFilters =
    selectedPlausibility !== "All" || selectedCategory !== "All";

  return (
    <div className="animate-fade-rise">
      {/* ── HERO SECTION ────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden border-b observatory-hero-bg"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-14">
          <div className="max-w-4xl space-y-5">
            <div
              className="inline-flex flex-wrap items-center gap-2 rounded-full border px-3.5 py-1 font-mono-code text-[11px] uppercase tracking-[0.14em]"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <Telescope className="h-3.5 w-3.5" />
              <span>Future Scenarios Observatory</span>
              <span className="opacity-50">·</span>
              <span>{futureScenarios.scenarios.length} Scenarios Evaluated</span>
              <span className="opacity-50">·</span>
              <span>2026–2100+</span>
            </div>

            <h1
              className="font-display font-semibold tracking-tight leading-[1.06]"
              style={{
                fontSize: "clamp(2.25rem, 4.6vw, 3.75rem)",
                color: "var(--ink-primary)",
              }}
            >
              Esoteric Prophecies vs. Empirical Trajectories
            </h1>

            <p
              className="text-base sm:text-lg leading-relaxed max-w-3xl"
              style={{ color: "var(--ink-secondary)" }}
            >
              A disciplined, side-by-side audit of eight high-stakes future
              scenarios—from AGI and tokenized banking to the Simulation
              Hypothesis, 4D/5D Ascension timelines, QFS/NESARA myths, time
              travel, and UAP/NHI disclosure—separating auditable trajectories
              from unfalsifiable conjecture and modern folklore.
            </p>

            {/* Quick Links to Round 3 Essays #11 & #12 */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/questions/future-scenarios-and-forecasts"
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all hover:brightness-110"
                style={{
                  backgroundColor: "var(--accent-brass)",
                  color: "#0B0D12",
                }}
              >
                <BookOpen className="h-4 w-4" />
                Read Essay #11: Future Scenarios &amp; Forecasts
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/questions/good-evil-angels-lucifer-conspirituality"
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:brightness-110"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--ink-primary)",
                }}
              >
                <BookOpen
                  className="h-4 w-4"
                  style={{ color: "var(--accent-brass)" }}
                />
                Essay #12: Good, Evil, Lucifer &amp; Conspirituality
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Plausibility Distribution Mini-Strip */}
          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {PLAUSIBILITY_ORDER.map((rating) => {
              const meta = PLAUSIBILITY_STYLES[rating];
              const Icon = meta.icon;
              const count = plausibilityCounts[rating] || 0;
              const active = selectedPlausibility === rating;
              return (
                <button
                  key={rating}
                  type="button"
                  onClick={() =>
                    setSelectedPlausibility((prev) =>
                      prev === rating ? "All" : rating
                    )
                  }
                  className="archive-card archive-card-interactive p-3.5 text-left cursor-pointer"
                  style={{
                    borderColor: active ? meta.color : undefined,
                    backgroundColor: active ? meta.bg : undefined,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-code text-2xl font-semibold"
                      style={{ color: meta.color }}
                    >
                      {count}
                    </span>
                    <Icon className="h-4 w-4" style={{ color: meta.color }} />
                  </div>
                  <div
                    className="mt-1 text-xs font-medium leading-snug"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {rating}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-10 space-y-10">
        {/* ── GROUNDED OVERALL COMPARATIVE FORECAST PANEL ────────────────── */}
        <section
          className="archive-card relative overflow-hidden p-6 sm:p-8 space-y-4"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <div
            className="absolute top-0 inset-x-0 h-[3px]"
            style={{ backgroundColor: "var(--accent-brass)" }}
          />
          <div
            className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.16em]"
            style={{ color: "var(--accent-brass)" }}
          >
            <Scale className="h-4 w-4" />
            Overall Comparative Synthesis
          </div>
          <h2
            className="font-display text-2xl sm:text-3xl font-semibold leading-snug"
            style={{ color: "var(--ink-primary)" }}
          >
            {futureScenarios.overall_synthesis.headline}
          </h2>
          <MarkdownContent
            markdown={futureScenarios.overall_synthesis.summary_markdown}
            className="text-sm sm:text-[15px] leading-relaxed"
          />
        </section>

        {/* ── FILTER CONTROLS ────────────────────────────────────────────── */}
        <section className="archive-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.14em]" style={{ color: "var(--accent-brass)" }}>
              <Filter className="h-3.5 w-3.5" />
              Filter Scenarios ({filteredScenarios.length} of{" "}
              {futureScenarios.scenarios.length})
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedPlausibility("All");
                  setSelectedCategory("All");
                }}
                className="font-mono-code text-xs underline underline-offset-4 cursor-pointer"
                style={{ color: "var(--accent-brass)" }}
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Plausibility Pills */}
          <div className="space-y-2">
            <div
              className="font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--ink-muted)" }}
            >
              Plausibility Rating
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedPlausibility("All")}
                className="rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
                style={{
                  borderColor:
                    selectedPlausibility === "All"
                      ? "var(--accent-brass)"
                      : "var(--border-hairline)",
                  backgroundColor:
                    selectedPlausibility === "All"
                      ? "var(--accent-brass-soft)"
                      : "var(--bg-surface-subtle)",
                  color:
                    selectedPlausibility === "All"
                      ? "var(--accent-brass)"
                      : "var(--ink-secondary)",
                }}
              >
                All ({futureScenarios.scenarios.length})
              </button>

              {PLAUSIBILITY_ORDER.map((rating) => {
                const meta = PLAUSIBILITY_STYLES[rating];
                const active = selectedPlausibility === rating;
                const count = plausibilityCounts[rating] || 0;
                return (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setSelectedPlausibility(rating)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      borderColor: active
                        ? meta.color
                        : "var(--border-hairline)",
                      backgroundColor: active
                        ? meta.bg
                        : "var(--bg-surface-subtle)",
                      color: active ? meta.color : "var(--ink-secondary)",
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    {rating} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Pills */}
          <div className="space-y-2">
            <div
              className="font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--ink-muted)" }}
            >
              Domain Category
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                style={{
                  borderColor:
                    selectedCategory === "All"
                      ? "var(--accent-brass)"
                      : "var(--border-hairline)",
                  backgroundColor:
                    selectedCategory === "All"
                      ? "var(--accent-brass-soft)"
                      : "var(--bg-surface-subtle)",
                  color:
                    selectedCategory === "All"
                      ? "var(--accent-brass)"
                      : "var(--ink-secondary)",
                }}
              >
                All Categories
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      borderColor: active
                        ? "var(--accent-celadon)"
                        : "var(--border-hairline)",
                      backgroundColor: active
                        ? "var(--accent-celadon-soft)"
                        : "var(--bg-surface-subtle)",
                      color: active
                        ? "var(--accent-celadon)"
                        : "var(--ink-secondary)",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── SCENARIO CARDS ─────────────────────────────────────────────── */}
        {filteredScenarios.length === 0 ? (
          <div className="archive-card p-10 text-center space-y-3">
            <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
              No scenarios match the current plausibility and category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedPlausibility("All");
                setSelectedCategory("All");
              }}
              className="rounded-md border px-3.5 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              Show all {futureScenarios.scenarios.length} scenarios
            </button>
          </div>
        ) : (
          <section className="space-y-6">
            {filteredScenarios.map((scenario) => {
              const originalIndex = futureScenarios.scenarios.findIndex(
                (s) => s.id === scenario.id
              );
              return (
                <ScenarioCard
                  key={scenario.id}
                  scenario={scenario}
                  index={originalIndex}
                />
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}
