import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  Info,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { LoadingState } from "../../components/LoadingState";
import { ConvergenceBadge } from "../../components/ConvergenceBadge";
import { DomainPill } from "../../components/DomainPill";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import {
  CONVERGENCE_TIER_META,
  CORE_QUESTION_LABELS,
  DOMAIN_ACCENTS,
  DOMAIN_SHORT_LABELS,
  EPISTEMIC_LABELS,
  type ClaimRecord,
  type ConvergenceCluster,
  type ConvergenceTier,
  type CoreQuestionId,
  type DomainId,
} from "../../types/data";

const ALL_TIERS: ConvergenceTier[] = [1, 2, 3, 4];

const ALL_CORE_QUESTIONS: CoreQuestionId[] = [
  "origin-of-universe",
  "dimensions-densities",
  "earth-history",
  "human-history",
  "other-civilizations",
  "afterlife",
  "purpose-of-life",
  "civilization-management",
  "time-travel-future",
];

const ALL_DOMAINS: DomainId[] = [
  "01-channeling",
  "02-remote-viewing",
  "03-ufo-crashes",
  "04-contact-abduction",
  "05-ancient-myth",
  "06-esotericism",
  "07-afterlife-nde",
  "08-modern-lore",
  "09-interviews-social",
  "10-psychedelics-shamanism",
  "11-megaliths-anomalies",
  "12-consciousness-physics",
  "13-mysticism-astral-energy",
  "14-alchemy-sound-healing",
  "15-cycles-memory-nonlocal",
];

type SortMode = "tier" | "claims" | "contradictions" | "domains";

export function ConvergencePage() {
  const {
    convergence,
    claims,
    loadConvergence,
    loadClaims,
    loadCatalog,
    loadEntities,
    claimById,
  } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedTiers, setSelectedTiers] = useState<Set<ConvergenceTier>>(new Set());
  const [selectedQuestion, setSelectedQuestion] = useState<CoreQuestionId | "all">("all");
  const [selectedDomain, setSelectedDomain] = useState<DomainId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("tier");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [showRubric, setShowRubric] = useState(false);

  const deepLinkScrolledRef = useRef<string | null>(null);

  useEffect(() => {
    void loadConvergence();
    void loadClaims();
    void loadCatalog();
    void loadEntities();
  }, [loadConvergence, loadClaims, loadCatalog, loadEntities]);

  // Handle ?cluster=<id> deep-link from HomePage or CommandSearch
  useEffect(() => {
    if (!convergence) return;
    const paramCluster = searchParams.get("cluster");
    if (!paramCluster || deepLinkScrolledRef.current === paramCluster) return;
    const exists = convergence.clusters.some((c) => c.id === paramCluster);
    if (!exists) return;
    deepLinkScrolledRef.current = paramCluster;
    setExpandedIds((prev) => new Set(prev).add(paramCluster));
    window.setTimeout(() => {
      document
        .getElementById(`cluster-${paramCluster}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
  }, [convergence, searchParams]);

  // Pre-compute tier distribution per core question for the visual bar chart
  const distributionByQuestion = useMemo(() => {
    if (!convergence) return [];
    return ALL_CORE_QUESTIONS.map((cq) => {
      const clusters = convergence.clusters.filter((c) => c.core_question === cq);
      const counts: Record<ConvergenceTier, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
      for (const c of clusters) counts[c.tier]++;
      return {
        id: cq,
        label: CORE_QUESTION_LABELS[cq],
        total: clusters.length,
        counts,
      };
    });
  }, [convergence]);

  // Filtered & sorted clusters
  const filteredClusters = useMemo(() => {
    if (!convergence) return [] as ConvergenceCluster[];
    const q = searchQuery.trim().toLowerCase();

    const list = convergence.clusters.filter((c) => {
      if (selectedTiers.size > 0 && !selectedTiers.has(c.tier)) return false;
      if (selectedQuestion !== "all" && c.core_question !== selectedQuestion) return false;
      if (selectedDomain !== "all" && !c.domains_represented.includes(selectedDomain)) {
        return false;
      }
      if (q) {
        const hay = [
          c.title,
          c.summary,
          c.agreement_summary,
          c.contradiction_summary,
          c.tier_rationale,
          CORE_QUESTION_LABELS[c.core_question],
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "claims") return b.total_claim_count - a.total_claim_count;
      if (sortMode === "contradictions") {
        return (
          b.contradicting_count - a.contradicting_count ||
          b.total_claim_count - a.total_claim_count
        );
      }
      if (sortMode === "domains") {
        return (
          b.domains_represented.length - a.domains_represented.length ||
          b.total_claim_count - a.total_claim_count
        );
      }
      return (
        a.tier - b.tier ||
        b.total_claim_count - a.total_claim_count ||
        a.title.localeCompare(b.title)
      );
    });
  }, [convergence, selectedTiers, selectedQuestion, selectedDomain, searchQuery, sortMode]);

  const toggleTier = (tier: ConvergenceTier) => {
    setSelectedTiers((prev) => {
      const next = new Set(prev);
      if (next.has(tier)) next.delete(tier);
      else next.add(tier);
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        if (searchParams.get("cluster") === id) {
          setSearchParams({}, { replace: true });
        }
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const clearFilters = () => {
    setSelectedTiers(new Set());
    setSelectedQuestion("all");
    setSelectedDomain("all");
    setSearchQuery("");
  };

  const hasFilters =
    selectedTiers.size > 0 ||
    selectedQuestion !== "all" ||
    selectedDomain !== "all" ||
    searchQuery.trim().length > 0;

  if (!convergence) {
    return <LoadingState label="Loading 40-cluster Convergence & Contradiction Matrix…" />;
  }

  const tierCountMap: Record<ConvergenceTier, number> = {
    1: convergence.stats.clusters_by_tier.tier_1,
    2: convergence.stats.clusters_by_tier.tier_2,
    3: convergence.stats.clusters_by_tier.tier_3,
    4: convergence.stats.clusters_by_tier.tier_4,
  };

  const maxQuestionTotal = Math.max(
    1,
    ...distributionByQuestion.map((d) => d.total)
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <header className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div
              className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest"
              style={{ color: "var(--accent-celadon)" }}
            >
              <Scale className="h-3.5 w-3.5" />
              Level 5 · 4-Tier Comparative Convergence Matrix
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
              Convergence &amp; Contradiction Matrix
            </h1>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
              Mapping{" "}
              <strong
                className="font-mono-code tabular-nums"
                style={{ color: "var(--ink-primary)" }}
              >
                {convergence.stats.total_claims_covered}
              </strong>{" "}
              unique attributed claims across{" "}
              <strong
                className="font-mono-code tabular-nums"
                style={{ color: "var(--ink-primary)" }}
              >
                {convergence.stats.total_clusters}
              </strong>{" "}
              thematic clusters and all {convergence.stats.core_questions_covered} core questions.
              Every cluster contrasts supporting traditions directly against contradicting or skeptical counter-claims.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowRubric((v) => !v)}
            className="inline-flex self-start lg:self-auto items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
            style={{
              borderColor: showRubric ? "var(--border-strong)" : "var(--border-hairline)",
              backgroundColor: showRubric ? "var(--accent-brass-soft)" : "var(--bg-surface)",
              color: showRubric ? "var(--accent-brass)" : "var(--ink-secondary)",
            }}
          >
            <Info className="h-3.5 w-3.5" />
            Scoring Rubric &amp; Methodology
          </button>
        </div>

        {showRubric && (
          <div
            className="archive-card p-5 space-y-3 animate-fade-rise"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              {ALL_TIERS.map((tier) => {
                const meta = CONVERGENCE_TIER_META[tier];
                const rubricKey = `tier_${tier}` as keyof typeof convergence.rubric;
                return (
                  <div
                    key={tier}
                    className="rounded-lg border p-3 space-y-1.5"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface-subtle)",
                    }}
                  >
                    <ConvergenceBadge tier={tier} compact />
                    <p className="leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                      {convergence.rubric[rubricKey] || meta.description}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
              Counting note: <span className="font-mono-code">stats.total_claims_covered</span> equals{" "}
              <strong style={{ color: "var(--ink-secondary)" }}>
                {convergence.stats.total_claims_covered}
              </strong>{" "}
              unique atomic claims. A few claims (such as <span className="font-mono-code">clm-ch-054</span>) are intentionally cross-linked as counter-claims across more than one cluster, so individual cluster counts should not be summed naively.
            </p>
          </div>
        )}
      </header>

      {/* Interactive 4-Tier KPI Strip + Total Claims Card */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div
          className="archive-card col-span-2 md:col-span-1 p-4 flex flex-col justify-between"
          style={{
            backgroundImage:
              "radial-gradient(circle at 100% 0%, var(--accent-brass-soft), transparent 70%)",
          }}
        >
          <span
            className="font-mono-code text-[10px] uppercase tracking-widest"
            style={{ color: "var(--accent-brass)" }}
          >
            Unique Claims Covered
          </span>
          <div className="mt-2 font-display text-4xl font-semibold tabular-nums">
            {convergence.stats.total_claims_covered}
          </div>
          <span className="mt-1 text-[11px]" style={{ color: "var(--ink-muted)" }}>
            across {convergence.stats.total_clusters} clusters
          </span>
        </div>

        {ALL_TIERS.map((tier) => {
          const meta = CONVERGENCE_TIER_META[tier];
          const active = selectedTiers.has(tier);
          return (
            <button
              key={tier}
              type="button"
              onClick={() => toggleTier(tier)}
              className="archive-card archive-card-interactive p-4 text-left cursor-pointer flex flex-col justify-between"
              style={{
                borderColor: active ? meta.colorVar : undefined,
                backgroundColor: active
                  ? `color-mix(in srgb, ${meta.colorVar} 10%, var(--bg-surface))`
                  : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono-code text-[10px] uppercase tracking-wider font-semibold"
                  style={{ color: meta.colorVar }}
                >
                  {meta.shortLabel}
                </span>
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: meta.colorVar }}
                />
              </div>
              <div className="mt-2 font-display text-3xl sm:text-4xl font-semibold tabular-nums">
                {tierCountMap[tier]}
              </div>
              <span
                className="mt-1 text-[11px] line-clamp-1"
                style={{ color: "var(--ink-muted)" }}
              >
                {active ? "Active filter · click to clear" : "Click to filter tier"}
              </span>
            </button>
          );
        })}
      </section>

      {/* Visual Convergence Distribution Bar Across All 9 Core Questions */}
      <section className="archive-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold">
              Cluster Distribution Across Core Questions
            </h2>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              Click any question bar to filter the matrix below. Notice how Tier 4 contradictions dominate contested topics like origin, civilizations, and control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {ALL_TIERS.map((tier) => (
              <span key={tier} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: CONVERGENCE_TIER_META[tier].colorVar }}
                />
                <span style={{ color: "var(--ink-secondary)" }}>T{tier}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {distributionByQuestion.map((item) => {
            const isActive = selectedQuestion === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setSelectedQuestion((prev) => (prev === item.id ? "all" : item.id))
                }
                className="rounded-lg border p-3 text-left cursor-pointer transition-all hover:border-[var(--border-strong)]"
                style={{
                  borderColor: isActive ? "var(--accent-brass)" : "var(--border-hairline)",
                  backgroundColor: isActive
                    ? "var(--accent-brass-soft)"
                    : "var(--bg-surface-subtle)",
                }}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="font-medium truncate">{item.label}</span>
                  <span
                    className="font-mono-code text-[11px] tabular-nums shrink-0"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {item.total} clusters
                  </span>
                </div>
                <div
                  className="flex h-2.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--border-subtle)" }}
                >
                  {ALL_TIERS.map((tier) => {
                    const count = item.counts[tier];
                    if (count === 0) return null;
                    const pct = (count / maxQuestionTotal) * 100;
                    return (
                      <div
                        key={tier}
                        title={`Tier ${tier}: ${count} cluster${count > 1 ? "s" : ""}`}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: CONVERGENCE_TIER_META[tier].colorVar,
                        }}
                      />
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="archive-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clusters by topic, agreement, or contradiction…"
              className="w-full rounded-lg border py-2 pl-9 pr-8 text-sm outline-none focus:border-[var(--accent-brass)]"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-canvas)",
                color: "var(--ink-primary)",
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: "var(--ink-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={selectedQuestion}
            onChange={(e) =>
              setSelectedQuestion(e.target.value as CoreQuestionId | "all")
            }
            aria-label="Filter by Core Question"
            className="rounded-lg border px-3 py-2 text-xs font-medium outline-none cursor-pointer"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-canvas)",
              color: "var(--ink-primary)",
            }}
          >
            <option value="all">All 9 Core Questions</option>
            {ALL_CORE_QUESTIONS.map((cq) => (
              <option key={cq} value={cq}>
                {CORE_QUESTION_LABELS[cq]} ({convergence.stats.clusters_by_core_question[cq]})
              </option>
            ))}
          </select>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Sort clusters"
            className="rounded-lg border px-3 py-2 text-xs font-medium outline-none cursor-pointer"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-canvas)",
              color: "var(--ink-primary)",
            }}
          >
            <option value="tier">Sort: Tier (T1 → T4)</option>
            <option value="claims">Sort: Most Claims</option>
            <option value="contradictions">Sort: Most Contradictions</option>
            <option value="domains">Sort: Most Domains</option>
          </select>
        </div>

        {/* Domain Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDomain("all")}
              className="rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors"
              style={{
                borderColor:
                  selectedDomain === "all" ? "var(--accent-brass)" : "var(--border-hairline)",
                backgroundColor:
                  selectedDomain === "all" ? "var(--accent-brass-soft)" : "transparent",
                color:
                  selectedDomain === "all" ? "var(--accent-brass)" : "var(--ink-secondary)",
              }}
            >
              All Domains
            </button>
            {ALL_DOMAINS.map((d) => {
              const active = selectedDomain === d;
              const accent = DOMAIN_ACCENTS[d];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDomain((prev) => (prev === d ? "all" : d))}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? accent : "var(--border-hairline)",
                    backgroundColor: active
                      ? `color-mix(in srgb, ${accent} 14%, transparent)`
                      : "transparent",
                    color: active ? "var(--ink-primary)" : "var(--ink-secondary)",
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: accent }}
                  />
                  {DOMAIN_SHORT_LABELS[d]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono-code tabular-nums" style={{ color: "var(--ink-muted)" }}>
              {filteredClusters.length} of {convergence.stats.total_clusters} shown
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-medium cursor-pointer underline"
                style={{ color: "var(--accent-brass)" }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Cluster Matrix List */}
      <section className="space-y-4">
        {filteredClusters.length === 0 ? (
          <div className="archive-card py-16 text-center space-y-2">
            <p className="font-display text-2xl">No matching clusters</p>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              Try clearing a domain, tier, or search filter to see the full 40-cluster matrix.
            </p>
          </div>
        ) : (
          filteredClusters.map((cluster) => {
            const isExpanded = expandedIds.has(cluster.id);
            const supportPct =
              cluster.total_claim_count > 0
                ? (cluster.supporting_count / cluster.total_claim_count) * 100
                : 0;
            const contraPct = 100 - supportPct;
            const tierMeta = CONVERGENCE_TIER_META[cluster.tier];

            const supportingClaims = isExpanded
              ? cluster.supporting_claim_ids
                  .map((id) => claimById.get(id))
                  .filter((c): c is ClaimRecord => Boolean(c))
              : [];
            const contradictingClaims = isExpanded
              ? cluster.contradicting_claim_ids
                  .map((id) => claimById.get(id))
                  .filter((c): c is ClaimRecord => Boolean(c))
              : [];

            return (
              <article
                key={cluster.id}
                id={`cluster-${cluster.id}`}
                className="archive-card overflow-hidden transition-colors"
                style={{
                  borderColor: isExpanded ? "var(--border-strong)" : undefined,
                  borderLeftWidth: "3px",
                  borderLeftColor: tierMeta.colorVar,
                }}
              >
                {/* Card Header (clickable to expand/collapse) */}
                <button
                  type="button"
                  onClick={() => toggleExpand(cluster.id)}
                  className="w-full p-5 text-left cursor-pointer space-y-3 hover:bg-[var(--bg-surface-subtle)] transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ConvergenceBadge tier={cluster.tier} />
                        <span
                          className="rounded border px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--accent-celestial-soft)",
                            color: "var(--accent-celestial)",
                          }}
                        >
                          {CORE_QUESTION_LABELS[cluster.core_question]}
                        </span>
                        <span
                          className="font-mono-code text-[11px] tabular-nums"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {cluster.source_count} sources · {cluster.domains_represented.length} domains
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-semibold leading-snug">
                        {cluster.title}
                      </h3>
                    </div>

                    {/* Support vs Contradiction split meter */}
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="w-44 space-y-1.5">
                        <div className="flex items-center justify-between font-mono-code text-[10px] tabular-nums">
                          <span style={{ color: "var(--accent-celadon)" }}>
                            {cluster.supporting_count} supporting
                          </span>
                          <span
                            style={{
                              color:
                                cluster.contradicting_count > 0
                                  ? "var(--accent-terracotta)"
                                  : "var(--ink-muted)",
                            }}
                          >
                            {cluster.contradicting_count} contesting
                          </span>
                        </div>
                        <div
                          className="flex h-2 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: "var(--border-subtle)" }}
                        >
                          <div
                            style={{
                              width: `${supportPct}%`,
                              backgroundColor: "var(--accent-celadon)",
                            }}
                          />
                          {cluster.contradicting_count > 0 && (
                            <div
                              style={{
                                width: `${contraPct}%`,
                                backgroundColor: "var(--accent-terracotta)",
                              }}
                            />
                          )}
                        </div>
                      </div>

                      <div
                        className="rounded-lg border p-1.5"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Summary + Domains */}
                  <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                    {cluster.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {cluster.domains_represented.map((d) => (
                      <DomainPill key={d} domainId={d} />
                    ))}
                  </div>
                </button>

                {/* Expanded Comparative Breakdown */}
                {isExpanded && (
                  <div
                    className="border-t px-5 py-5 space-y-5 animate-fade-rise"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface-subtle)",
                    }}
                  >
                    {/* Tier Rationale */}
                    <div
                      className="rounded-lg border px-4 py-3 text-xs leading-relaxed"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <span
                        className="font-mono-code text-[10px] uppercase tracking-wider mr-2 font-semibold"
                        style={{ color: tierMeta.colorVar }}
                      >
                        Scoring Rationale
                      </span>
                      {cluster.tier_rationale}
                    </div>

                    {/* Agreement vs Contradiction summaries */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div
                        className="rounded-lg border p-4 space-y-1.5"
                        style={{
                          borderColor:
                            "color-mix(in srgb, var(--accent-celadon) 35%, transparent)",
                          backgroundColor: "var(--accent-celadon-soft)",
                        }}
                      >
                        <div
                          className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider font-semibold"
                          style={{ color: "var(--accent-celadon)" }}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Cross-Tradition Agreement Summary
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: "var(--ink-primary)" }}>
                          {cluster.agreement_summary}
                        </p>
                      </div>

                      <div
                        className="rounded-lg border p-4 space-y-1.5"
                        style={{
                          borderColor:
                            cluster.contradicting_count > 0
                              ? "color-mix(in srgb, var(--accent-terracotta) 35%, transparent)"
                              : "var(--border-hairline)",
                          backgroundColor:
                            cluster.contradicting_count > 0
                              ? "var(--accent-terracotta-soft)"
                              : "var(--bg-surface)",
                        }}
                      >
                        <div
                          className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-wider font-semibold"
                          style={{
                            color:
                              cluster.contradicting_count > 0
                                ? "var(--accent-terracotta)"
                                : "var(--ink-muted)",
                          }}
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Contradiction &amp; Divergence Summary
                        </div>
                        <p
                          className="text-xs leading-relaxed"
                          style={{
                            color:
                              cluster.contradicting_count > 0
                                ? "var(--ink-primary)"
                                : "var(--ink-secondary)",
                          }}
                        >
                          {cluster.contradiction_summary}
                        </p>
                      </div>
                    </div>

                    {/* Side-by-side Supporting vs Contradicting Claims */}
                    {!claims ? (
                      <div
                        className="py-6 text-center font-mono-code text-xs"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Loading attributed atomic claims…
                      </div>
                    ) : (
                      <div className="grid gap-5 lg:grid-cols-2">
                        {/* Supporting Column */}
                        <div className="space-y-3">
                          <h4
                            className="flex items-center justify-between font-mono-code text-[11px] uppercase tracking-wider pb-1.5 border-b"
                            style={{
                              color: "var(--accent-celadon)",
                              borderColor:
                                "color-mix(in srgb, var(--accent-celadon) 35%, transparent)",
                            }}
                          >
                            <span>Supporting Claims</span>
                            <span className="tabular-nums">{supportingClaims.length}</span>
                          </h4>
                          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                            {supportingClaims.map((clm) => (
                              <ClaimComparisonCard key={clm.id} claim={clm} side="support" />
                            ))}
                          </div>
                        </div>

                        {/* Contradicting Column */}
                        <div className="space-y-3">
                          <h4
                            className="flex items-center justify-between font-mono-code text-[11px] uppercase tracking-wider pb-1.5 border-b"
                            style={{
                              color: "var(--accent-terracotta)",
                              borderColor:
                                "color-mix(in srgb, var(--accent-terracotta) 35%, transparent)",
                            }}
                          >
                            <span>Contradicting / Contesting Claims</span>
                            <span className="tabular-nums">{contradictingClaims.length}</span>
                          </h4>
                          {contradictingClaims.length === 0 ? (
                            <div
                              className="rounded-lg border border-dashed p-5 text-xs text-center"
                              style={{
                                borderColor: "var(--border-hairline)",
                                color: "var(--ink-muted)",
                              }}
                            >
                              No directly contradicting atomic claims are cataloged for this cluster across the current corpus.
                            </div>
                          ) : (
                            <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                              {contradictingClaims.map((clm) => (
                                <ClaimComparisonCard key={clm.id} claim={clm} side="contra" />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Cluster-level Source & Entity Chips */}
                    {(cluster.entity_ids.length > 0 || cluster.source_ids.length > 0) && (
                      <div
                        className="border-t pt-4 space-y-3"
                        style={{ borderColor: "var(--border-hairline)" }}
                      >
                        {cluster.entity_ids.length > 0 && (
                          <div className="space-y-1.5">
                            <div
                              className="font-mono-code text-[10px] uppercase tracking-wider"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              Key Entities ({cluster.entity_ids.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {cluster.entity_ids.slice(0, 14).map((eid) => (
                                <EntityChip key={eid} entityId={eid} />
                              ))}
                              {cluster.entity_ids.length > 14 && (
                                <span
                                  className="font-mono-code text-[10px] self-center px-1"
                                  style={{ color: "var(--ink-muted)" }}
                                >
                                  +{cluster.entity_ids.length - 14} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                        {cluster.source_ids.length > 0 && (
                          <div className="space-y-1.5">
                            <div
                              className="font-mono-code text-[10px] uppercase tracking-wider"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              Cited Sources ({cluster.source_ids.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {cluster.source_ids.slice(0, 12).map((sid) => (
                                <CitationChip key={sid} sourceId={sid} />
                              ))}
                              {cluster.source_ids.length > 12 && (
                                <span
                                  className="font-mono-code text-[10px] self-center px-1"
                                  style={{ color: "var(--ink-muted)" }}
                                >
                                  +{cluster.source_ids.length - 12} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}

function ClaimComparisonCard({
  claim,
  side,
}: {
  claim: ClaimRecord;
  side: "support" | "contra";
}) {
  const accent = side === "support" ? "var(--accent-celadon)" : "var(--accent-terracotta)";
  return (
    <div
      className="rounded-lg border p-3.5 space-y-2"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--bg-surface)",
        borderLeftWidth: "2px",
        borderLeftColor: accent,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <DomainPill domainId={claim.domain_id} />
          <span
            className="rounded px-1.5 py-0.5 font-mono-code text-[9px] uppercase"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-muted)",
            }}
          >
            {EPISTEMIC_LABELS[claim.epistemic_category] || claim.epistemic_category}
          </span>
        </div>
        <span className="font-mono-code text-[9px]" style={{ color: "var(--ink-muted)" }}>
          {claim.id}
        </span>
      </div>
      <div className="font-medium text-sm leading-snug">{claim.claim_title}</div>
      <p className="text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
        {claim.claim_text}
      </p>
      {claim.citation_reference && (
        <div
          className="font-mono-code text-[10px] leading-snug"
          style={{ color: "var(--ink-muted)" }}
        >
          Ref: {claim.citation_reference}
        </div>
      )}
      {(claim.source_ids.length > 0 || claim.entity_ids.length > 0) && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {claim.source_ids.slice(0, 3).map((sid) => (
            <CitationChip key={sid} sourceId={sid} />
          ))}
          {claim.entity_ids.slice(0, 2).map((eid) => (
            <EntityChip key={eid} entityId={eid} />
          ))}
        </div>
      )}
    </div>
  );
}

export default ConvergencePage;
