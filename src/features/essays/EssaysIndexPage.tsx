import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { ConvergenceBadge } from "../../components/ConvergenceBadge";
import { LoadingState } from "../../components/LoadingState";
import {
  CONVERGENCE_TIER_META,
  CORE_QUESTION_LABELS,
  type ConvergenceTier,
} from "../../types/data";
import { toRomanNumeral, truncateText } from "./essayUtils";

const TIERS: ConvergenceTier[] = [1, 2, 3, 4];

export function EssaysIndexPage() {
  const { essays, loadEssays } = useData();
  const [query, setQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<ConvergenceTier | "all">("all");

  useEffect(() => {
    void loadEssays();
  }, [loadEssays]);

  const sortedEssays = useMemo(() => {
    if (!essays) return [];
    return [...essays.essays].sort((a, b) => a.order - b.order);
  }, [essays]);

  const totalStats = useMemo(() => {
    if (!sortedEssays.length) {
      return { readingTime: 0, citedSources: 0, sections: 0 };
    }
    const citedSet = new Set<string>();
    let readingTime = 0;
    let sections = 0;
    for (const e of sortedEssays) {
      readingTime += e.reading_time_minutes;
      sections += e.sections.length;
      for (const sid of e.cited_source_ids) citedSet.add(sid);
    }
    return { readingTime, citedSources: citedSet.size, sections };
  }, [sortedEssays]);

  const tierCounts = useMemo(() => {
    const counts: Record<ConvergenceTier, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const e of sortedEssays) {
      counts[e.dominant_convergence_tier] += 1;
    }
    return counts;
  }, [sortedEssays]);

  const filteredEssays = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedEssays.filter((essay) => {
      if (tierFilter !== "all" && essay.dominant_convergence_tier !== tierFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        essay.title,
        essay.subtitle,
        essay.executive_synthesis,
        CORE_QUESTION_LABELS[essay.core_question] || "",
        ...essay.traditions_compared.map((t) => `${t.tradition} ${t.core_claim}`),
        ...essay.sections.map((s) => s.heading),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sortedEssays, query, tierFilter]);

  if (!essays) {
    return <LoadingState label="Loading 10 comparative synthesis essays…" />;
  }

  return (
    <div className="min-h-screen">
      {/* Editorial Anthology Hero */}
      <section
        className="observatory-hero-bg border-b"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-12 pb-10 sm:pt-16 sm:pb-12">
          <div className="max-w-3xl space-y-4 animate-fade-rise">
            <div
              className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em]"
              style={{ color: "var(--accent-brass)" }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Core Questions Anthology · Monographs I–X
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08]"
              style={{ color: "var(--ink-primary)" }}
            >
              Comparative Synthesis Essays
            </h1>
            <p
              className="text-base sm:text-lg leading-relaxed max-w-2xl"
              style={{ color: "var(--ink-secondary)" }}
            >
              Ten long-form scholarly essays mapping where channeling corpora,
              remote viewing transcripts, ancient myth, esoteric treatises,
              afterlife research, and modern empirical baselines converge—and
              where they sharply contradict.
            </p>
          </div>

          {/* Archival Metrics Strip */}
          <div
            className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl animate-fade-rise"
            style={{ animationDelay: "80ms" }}
          >
            {[
              {
                label: "Essays",
                value: essays.total,
                sub: `${totalStats.sections} structured sections`,
                icon: FileText,
              },
              {
                label: "Total Volume",
                value: essays.total_words.toLocaleString(),
                sub: "words of synthesis",
                icon: Layers,
              },
              {
                label: "Reading Time",
                value: `${totalStats.readingTime} min`,
                sub: "complete anthology",
                icon: Clock,
              },
              {
                label: "Unique Sources",
                value: totalStats.citedSources,
                sub: "cited across I–X",
                icon: Sparkles,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="archive-card px-4 py-3.5 flex flex-col justify-between"
              >
                <div
                  className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-widest"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <span>{stat.label}</span>
                  <stat.icon
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--accent-brass)" }}
                  />
                </div>
                <div
                  className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tabular-nums leading-none"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {stat.value}
                </div>
                <div
                  className="mt-1 text-xs"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {stat.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-8 pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Convergence Tier Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTierFilter("all")}
              className="rounded-full border px-3 py-1.5 font-mono-code text-[11px] font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  tierFilter === "all"
                    ? "var(--accent-brass-soft)"
                    : "var(--bg-surface)",
                borderColor:
                  tierFilter === "all"
                    ? "var(--border-strong)"
                    : "var(--border-hairline)",
                color:
                  tierFilter === "all"
                    ? "var(--accent-brass)"
                    : "var(--ink-secondary)",
              }}
            >
              All Essays ({sortedEssays.length})
            </button>
            {TIERS.map((tier) => {
              const count = tierCounts[tier];
              const active = tierFilter === tier;
              const meta = CONVERGENCE_TIER_META[tier];
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(active ? "all" : tier)}
                  disabled={count === 0}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono-code text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: active
                      ? "var(--bg-surface-elevated)"
                      : "var(--bg-surface)",
                    borderColor: active ? meta.colorVar : "var(--border-hairline)",
                    color: active ? meta.colorVar : "var(--ink-secondary)",
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: meta.colorVar }}
                  />
                  {meta.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Keyword Search */}
          <div className="relative w-full lg:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, traditions, questions…"
              className="w-full rounded-lg border pl-9 pr-9 py-2 text-sm transition-colors focus:outline-none"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--ink-primary)",
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer hover:opacity-80"
                style={{ color: "var(--ink-muted)" }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Anthology Grid */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        {filteredEssays.length === 0 ? (
          <div className="archive-card p-12 text-center space-y-3">
            <p className="font-display text-2xl" style={{ color: "var(--ink-primary)" }}>
              No essays match your filter
            </p>
            <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
              Try clearing your search query or selecting a different convergence tier.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTierFilter("all");
              }}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-mono-code text-xs cursor-pointer"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredEssays.map((essay, idx) => {
              const roman = toRomanNumeral(essay.order);
              const qLabel =
                CORE_QUESTION_LABELS[essay.core_question] || essay.core_question;

              return (
                <Link
                  key={essay.slug}
                  to={`/questions/${essay.slug}`}
                  className="archive-card archive-card-interactive group relative overflow-hidden p-6 sm:p-7 flex flex-col justify-between animate-fade-rise"
                  style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                >
                  {/* Subtle Roman Numeral Watermark */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none select-none font-display text-[6.5rem] leading-none font-semibold absolute -top-2 right-5 opacity-[0.055] group-hover:opacity-[0.095] transition-opacity"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    {roman}
                  </span>

                  <div className="relative space-y-4">
                    {/* Meta Eyebrow */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-mono-code text-xs font-semibold tracking-wider uppercase"
                          style={{ color: "var(--accent-brass)" }}
                        >
                          Essay {roman}
                        </span>
                        <span style={{ color: "var(--border-strong)" }}>·</span>
                        <span
                          className="rounded border px-2 py-0.5 font-mono-code text-[10px] uppercase tracking-wider"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--bg-surface-subtle)",
                            color: "var(--ink-secondary)",
                          }}
                        >
                          {qLabel}
                        </span>
                      </div>
                      <ConvergenceBadge
                        tier={essay.dominant_convergence_tier}
                        compact
                      />
                    </div>

                    {/* Title & Subtitle */}
                    <div className="space-y-1.5 pr-10">
                      <h2
                        className="font-display text-2xl sm:text-[1.75rem] font-semibold leading-snug group-hover:text-[var(--accent-brass)] transition-colors"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {essay.title}
                      </h2>
                      <p
                        className="font-serif-editorial text-base italic leading-snug"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {essay.subtitle}
                      </p>
                    </div>

                    {/* Executive Synthesis Preview */}
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      {truncateText(essay.executive_synthesis, 240)}
                    </p>
                  </div>

                  {/* Card Footer Metrics */}
                  <div
                    className="relative mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-3"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-code text-[11px] tabular-nums"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {essay.reading_time_minutes} min
                      </span>
                      <span>{essay.sections.length} sections</span>
                      <span>{essay.cited_source_ids.length} sources</span>
                      <span className="hidden sm:inline">
                        {essay.traditions_compared.length} traditions
                      </span>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 font-mono-code text-[11px] uppercase tracking-wider font-medium group-hover:translate-x-0.5 transition-transform"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      Read
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default EssaysIndexPage;
