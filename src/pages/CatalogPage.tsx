import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  ExternalLink,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
} from "lucide-react";
import { useData } from "../context/DataContext";
import { DomainPill } from "../components/DomainPill";
import { LoadingState } from "../components/LoadingState";
import {
  CORE_QUESTION_LABELS,
  EPISTEMIC_LABELS,
  type CoreQuestionId,
  type DomainId,
  type EpistemicCategory,
  type PriorityTier,
} from "../types/data";

const TIER_ORDER: Record<PriorityTier, number> = { S: 0, A: 1, B: 2, C: 3 };
const TIER_COLORS: Record<PriorityTier, { bg: string; color: string }> = {
  S: { bg: "var(--accent-brass-soft)", color: "var(--accent-brass)" },
  A: { bg: "var(--accent-celadon-soft)", color: "var(--accent-celadon)" },
  B: { bg: "var(--accent-celestial-soft)", color: "var(--accent-celestial)" },
  C: { bg: "var(--bg-surface-elevated)", color: "var(--ink-muted)" },
};

const PAGE_SIZE = 48;

export function CatalogPage() {
  const { catalog, loadCatalog, openSource } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q") || "";
  const domainFilter: DomainId | "all" =
    (searchParams.get("domain") as DomainId | null) || "all";
  const l2Filter = searchParams.get("subject") || "all";
  const typeFilter = searchParams.get("type") || "all";
  const epistemicFilter: EpistemicCategory | "all" =
    (searchParams.get("epistemic") as EpistemicCategory | null) || "all";
  const questionFilter: CoreQuestionId | "all" =
    (searchParams.get("question") as CoreQuestionId | null) || "all";
  const selectedTiers = useMemo<PriorityTier[]>(() => {
    const t = searchParams.get("tier");
    if (!t) return [];
    return t
      .split(",")
      .filter((x): x is PriorityTier => ["S", "A", "B", "C"].includes(x));
  }, [searchParams]);
  const verifiedOnly = searchParams.get("verified") === "1";

  const [sortBy, setSortBy] = useState<"tier" | "title" | "domain" | "verified">("tier");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Reset pagination whenever URL filters change
  const paramsKey = searchParams.toString();
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [paramsKey]);

  const updateParams = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutate(next);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setQuery = (val: string) =>
    updateParams((next) => {
      if (val) next.set("q", val);
      else next.delete("q");
    });

  const setDomainFilter = (val: DomainId | "all") =>
    updateParams((next) => {
      if (val !== "all") next.set("domain", val);
      else next.delete("domain");
      next.delete("subject");
    });

  const setL2Filter = (val: string) =>
    updateParams((next) => {
      if (val !== "all") next.set("subject", val);
      else next.delete("subject");
    });

  const setTypeFilter = (val: string) =>
    updateParams((next) => {
      if (val !== "all") next.set("type", val);
      else next.delete("type");
    });

  const setEpistemicFilter = (val: EpistemicCategory | "all") =>
    updateParams((next) => {
      if (val !== "all") next.set("epistemic", val);
      else next.delete("epistemic");
    });

  const setQuestionFilter = (val: CoreQuestionId | "all") =>
    updateParams((next) => {
      if (val !== "all") next.set("question", val);
      else next.delete("question");
    });

  const toggleVerifiedOnly = () =>
    updateParams((next) => {
      if (next.get("verified") === "1") next.delete("verified");
      else next.set("verified", "1");
    });

  const availableSubjects = useMemo(() => {
    if (!catalog) return [];
    if (domainFilter === "all") {
      return catalog.domains.flatMap((d) =>
        d.level2_subjects.map((s) => ({
          ...s,
          domainShort: d.short_name,
        }))
      );
    }
    const dom = catalog.domains.find((d) => d.domain_id === domainFilter);
    return (dom?.level2_subjects || []).map((s) => ({
      ...s,
      domainShort: dom?.short_name || "",
    }));
  }, [catalog, domainFilter]);

  const sourceTypes = useMemo(() => {
    if (!catalog) return [];
    const counts = new Map<string, number>();
    for (const s of catalog.sources) {
      counts.set(s.type, (counts.get(s.type) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [catalog]);

  const filteredSources = useMemo(() => {
    if (!catalog) return [];
    const q = query.trim().toLowerCase();

    const list = catalog.sources.filter((s) => {
      if (domainFilter !== "all" && s.domain_id !== domainFilter && !s.secondary_domains.includes(domainFilter)) {
        return false;
      }
      if (l2Filter !== "all" && s.level2_subject_id !== l2Filter) return false;
      if (typeFilter !== "all" && s.type !== typeFilter) return false;
      if (epistemicFilter !== "all" && s.epistemic_category !== epistemicFilter) return false;
      if (questionFilter !== "all" && !s.core_questions.includes(questionFilter)) return false;
      if (selectedTiers.length > 0 && !selectedTiers.includes(s.priority_tier)) return false;
      if (verifiedOnly && !s.url_verified) return false;

      if (q) {
        const match =
          s.title.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          s.authors_or_channels.some((a) => a.toLowerCase().includes(q)) ||
          (s.purported_source_entity && s.purported_source_entity.toLowerCase().includes(q)) ||
          s.key_concepts.some((k) => k.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "tier") {
        const diff = TIER_ORDER[a.priority_tier] - TIER_ORDER[b.priority_tier];
        if (diff !== 0) return diff;
        if (a.url_verified !== b.url_verified) return a.url_verified ? -1 : 1;
        return a.title.localeCompare(b.title);
      }
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "domain") {
        const d = a.domain_id.localeCompare(b.domain_id);
        return d !== 0 ? d : a.title.localeCompare(b.title);
      }
      if (sortBy === "verified") {
        if (a.url_verified !== b.url_verified) return a.url_verified ? -1 : 1;
        return TIER_ORDER[a.priority_tier] - TIER_ORDER[b.priority_tier];
      }
      return 0;
    });

    return list;
  }, [
    catalog,
    query,
    domainFilter,
    l2Filter,
    typeFilter,
    epistemicFilter,
    questionFilter,
    selectedTiers,
    verifiedOnly,
    sortBy,
  ]);

  const toggleTier = (tier: PriorityTier) => {
    updateParams((next) => {
      const updated = selectedTiers.includes(tier)
        ? selectedTiers.filter((t) => t !== tier)
        : [...selectedTiers, tier];
      if (updated.length > 0) next.set("tier", updated.join(","));
      else next.delete("tier");
    });
  };

  const resetFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters =
    Boolean(query.trim()) ||
    domainFilter !== "all" ||
    l2Filter !== "all" ||
    typeFilter !== "all" ||
    epistemicFilter !== "all" ||
    questionFilter !== "all" ||
    selectedTiers.length > 0 ||
    verifiedOnly;

  if (!catalog) {
    return <LoadingState label="Loading canonical archive sources…" />;
  }

  const displayed = filteredSources.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-6 animate-fade-rise">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="space-y-1.5">
          <div className="font-mono-code text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--accent-brass)" }}>
            Master Archival Index · {catalog.domains.length} Macro-Domains ·{" "}
            {catalog.domains.reduce((sum, d) => sum + d.level2_subject_count, 0)} Level-2 Subjects
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Source Catalog
          </h1>
          <p className="text-sm max-w-2xl" style={{ color: "var(--ink-secondary)" }}>
            Search and facet all {catalog.sources.length} deduplicated primary texts,
            declassified FOIA files, clinical studies, channeling corpora, and scholarly
            critiques. Click any entry to inspect its full archival dossier.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono-code text-xs">
          <span
            className="rounded-md border px-3 py-1.5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--ink-primary)",
            }}
          >
            Showing <strong style={{ color: "var(--accent-brass)" }}>{filteredSources.length}</strong> of{" "}
            {catalog.sources.length}
          </span>
          <div
            className="inline-flex rounded-md border p-0.5"
            style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--bg-surface)" }}
          >
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className="rounded p-1.5 cursor-pointer"
              aria-label="Card grid view"
              style={{
                backgroundColor: viewMode === "cards" ? "var(--accent-brass-soft)" : "transparent",
                color: viewMode === "cards" ? "var(--accent-brass)" : "var(--ink-muted)",
              }}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className="rounded p-1.5 cursor-pointer"
              aria-label="Compact table view"
              style={{
                backgroundColor: viewMode === "table" ? "var(--accent-brass-soft)" : "transparent",
                color: viewMode === "table" ? "var(--accent-brass)" : "var(--ink-muted)",
              }}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Facet Filter Bar */}
      <div className="archive-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search box */}
          <div className="md:col-span-5 relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, author, concept, summary, or src-* ID…"
              className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            />
          </div>

          {/* Domain select */}
          <div className="md:col-span-3">
            <select
              aria-label="Filter by domain"
              value={domainFilter}
              onChange={(e) => {
                setDomainFilter(e.target.value as DomainId | "all");
              }}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="all">All {catalog.domains.length} Macro-Domains</option>
              {catalog.domains.map((d) => (
                <option key={d.domain_id} value={d.domain_id}>
                  {d.short_name} ({d.source_count})
                </option>
              ))}
            </select>
          </div>

          {/* Level-2 Subject select */}
          <div className="md:col-span-4">
            <select
              aria-label="Filter by Level-2 subject"
              value={l2Filter}
              onChange={(e) => setL2Filter(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="all">
                All Level-2 Subjects ({availableSubjects.length})
              </option>
              {availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {domainFilter === "all" ? `[${s.domainShort}] ` : ""}
                  {s.name} ({s.source_count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Second row: Type, Epistemic, Core Question, Sort */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by source type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            <option value="all">All Source Types</option>
            {sourceTypes.map(([t, count]) => (
              <option key={t} value={t}>
                {t.replace(/_/g, " ")} ({count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by epistemic category"
            value={epistemicFilter}
            onChange={(e) => setEpistemicFilter(e.target.value as EpistemicCategory | "all")}
            className="rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            <option value="all">All Epistemic Categories</option>
            {(Object.entries(EPISTEMIC_LABELS) as [EpistemicCategory, string][]).map(
              ([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              )
            )}
          </select>

          <select
            aria-label="Filter by core question"
            value={questionFilter}
            onChange={(e) => setQuestionFilter(e.target.value as CoreQuestionId | "all")}
            className="rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            <option value="all">All 9 Core Questions</option>
            {(Object.entries(CORE_QUESTION_LABELS) as [CoreQuestionId, string][]).map(
              ([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              )
            )}
          </select>

          <select
            aria-label="Sort sources"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            <option value="tier">Sort: Priority Tier (S → C)</option>
            <option value="title">Sort: Title (A → Z)</option>
            <option value="domain">Sort: Macro-Domain</option>
            <option value="verified">Sort: Verified URLs First</option>
          </select>
        </div>

        {/* Third row: Tier pills, Verified toggle, Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono-code text-[11px] uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
              <Filter className="h-3 w-3" />
              Tier:
            </span>
            {(["S", "A", "B", "C"] as PriorityTier[]).map((tier) => {
              const active = selectedTiers.includes(tier);
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => toggleTier(tier)}
                  className="rounded-md border px-2.5 py-1 font-mono-code text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? TIER_COLORS[tier].color : "var(--border-hairline)",
                    backgroundColor: active ? TIER_COLORS[tier].bg : "transparent",
                    color: active ? TIER_COLORS[tier].color : "var(--ink-secondary)",
                  }}
                >
                  Tier {tier}
                </button>
              );
            })}

            <button
              type="button"
              onClick={toggleVerifiedOnly}
              className="ml-1 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors"
              style={{
                borderColor: verifiedOnly ? "var(--accent-celadon)" : "var(--border-hairline)",
                backgroundColor: verifiedOnly ? "var(--accent-celadon-soft)" : "transparent",
                color: verifiedOnly ? "var(--accent-celadon)" : "var(--ink-secondary)",
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified URLs Only
            </button>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer hover:brightness-110"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-secondary)",
              }}
            >
              <RotateCcw className="h-3 w-3" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {filteredSources.length === 0 ? (
        <div className="archive-card py-16 px-6 text-center space-y-3">
          <p className="font-display text-2xl">No archival sources match these filters</p>
          <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
            Try broadening your search terms or resetting one of the active facets.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--accent-brass-soft)",
              color: "var(--accent-brass)",
            }}
          >
            Reset all filters
          </button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayed.map((src) => (
            <article
              key={src.id}
              onClick={() => openSource(src.id)}
              className="archive-card archive-card-interactive p-5 flex flex-col justify-between gap-3.5 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono-code text-[10px] font-semibold"
                      style={{
                        backgroundColor: TIER_COLORS[src.priority_tier].bg,
                        color: TIER_COLORS[src.priority_tier].color,
                      }}
                    >
                      {src.priority_tier}
                    </span>
                    <DomainPill domainId={src.domain_id} />
                    {src.url_verified && (
                      <span
                        title="Verified live primary URL"
                        className="inline-flex items-center gap-0.5 font-mono-code text-[10px]"
                        style={{ color: "var(--accent-celadon)" }}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <span className="font-mono-code text-[10px] shrink-0" style={{ color: "var(--ink-muted)" }}>
                    {src.year_or_span ? src.year_or_span.slice(0, 18) : src.type}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-xl font-semibold leading-snug" style={{ color: "var(--ink-primary)" }}>
                    {src.title}
                  </h2>
                  {src.authors_or_channels.length > 0 && (
                    <p className="text-xs mt-0.5 truncate" style={{ color: "var(--ink-muted)" }}>
                      {src.authors_or_channels.join(", ")}
                    </p>
                  )}
                </div>

                <p className="text-xs leading-relaxed line-clamp-3" style={{ color: "var(--ink-secondary)" }}>
                  {src.summary}
                </p>
              </div>

              <div
                className="flex items-center justify-between gap-2 border-t pt-3 font-mono-code text-[10px]"
                style={{ borderColor: "var(--border-subtle)", color: "var(--ink-muted)" }}
              >
                <span className="truncate">
                  {EPISTEMIC_LABELS[src.epistemic_category]}
                </span>
                <span className="shrink-0" style={{ color: "var(--accent-brass)" }}>
                  Inspect →
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="archive-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr
                className="border-b font-mono-code text-[10px] uppercase tracking-wider"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                  color: "var(--ink-muted)",
                }}
              >
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Title &amp; Authors</th>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Epistemic</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">URL</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((src) => (
                <tr
                  key={src.id}
                  onClick={() => openSource(src.id)}
                  className="border-b cursor-pointer transition-colors hover:bg-white/[0.03]"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <td className="px-4 py-3">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono-code text-[10px] font-semibold"
                      style={{
                        backgroundColor: TIER_COLORS[src.priority_tier].bg,
                        color: TIER_COLORS[src.priority_tier].color,
                      }}
                    >
                      {src.priority_tier}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-md">
                    <div className="font-medium text-sm" style={{ color: "var(--ink-primary)" }}>
                      {src.title}
                    </div>
                    {src.authors_or_channels.length > 0 && (
                      <div className="truncate mt-0.5" style={{ color: "var(--ink-muted)" }}>
                        {src.authors_or_channels.join(", ")}
                        {src.year_or_span ? ` · ${src.year_or_span}` : ""}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <DomainPill domainId={src.domain_id} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: "var(--ink-secondary)" }}>
                    {EPISTEMIC_LABELS[src.epistemic_category]}
                  </td>
                  <td className="px-4 py-3 font-mono-code whitespace-nowrap" style={{ color: "var(--ink-muted)" }}>
                    {src.type.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {src.url ? (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 hover:underline"
                        style={{
                          color: src.url_verified ? "var(--accent-celadon)" : "var(--ink-muted)",
                        }}
                      >
                        {src.url_verified && <CheckCircle2 className="h-3 w-3" />}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span style={{ color: "var(--ink-muted)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Load More Pagination */}
      {visibleCount < filteredSources.length && (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="rounded-lg border px-6 py-2.5 text-sm font-medium cursor-pointer transition-colors hover:brightness-110"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--accent-brass)",
            }}
          >
            Load more sources ({filteredSources.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
