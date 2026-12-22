import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  GitBranch,
  Layers,
  Network,
  Search,
  Sparkles,
  Telescope,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import {
  DOMAIN_ACCENTS,
  DOMAIN_SHORT_LABELS,
  type DomainId,
} from "../../types/data";
import {
  ALL_DOMAIN_IDS,
  isCanonicalSourceId,
  parseWhyInteresting,
} from "./rabbitHoleUtils";

type ActiveTab = "deep-dives" | "leads";
type LeadSort = "connectivity" | "domains" | "members" | "alpha";

export function RabbitHolesPage() {
  const { rabbitHoles, loadRabbitHoles, loadCatalog, loadEntities } = useData();
  const [activeTab, setActiveTab] = useState<ActiveTab>("deep-dives");
  const [domainFilter, setDomainFilter] = useState<DomainId | "all">("all");
  const [query, setQuery] = useState("");
  const [leadSort, setLeadSort] = useState<LeadSort>("domains");
  const [only3PlusDomains, setOnly3PlusDomains] = useState(false);
  const [onlyMultiOrigin, setOnlyMultiOrigin] = useState(false);
  const [expandedLeadIds, setExpandedLeadIds] = useState<Set<string>>(
    () => new Set()
  );

  useEffect(() => {
    void loadRabbitHoles();
    void loadCatalog();
    void loadEntities();
  }, [loadRabbitHoles, loadCatalog, loadEntities]);

  const totalDiscoveredSources = useMemo(() => {
    if (!rabbitHoles) return 0;
    return rabbitHoles.deep_dives.reduce(
      (sum, dd) => sum + dd.newly_discovered_sources.length,
      0
    );
  }, [rabbitHoles]);

  const filteredDeepDives = useMemo(() => {
    if (!rabbitHoles) return [];
    const q = query.trim().toLowerCase();
    return rabbitHoles.deep_dives.filter((dd) => {
      if (
        domainFilter !== "all" &&
        dd.domain_id !== domainFilter &&
        !dd.linked_domains.includes(domainFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [
        dd.title,
        dd.summary,
        ...dd.newly_discovered_sources,
        ...dd.linked_entity_ids,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rabbitHoles, domainFilter, query]);

  const filteredLeads = useMemo(() => {
    if (!rabbitHoles) return [];
    const q = query.trim().toLowerCase();
    const list = rabbitHoles.rabbit_holes.filter((rh) => {
      if (
        domainFilter !== "all" &&
        !rh.origin_domains.includes(domainFilter) &&
        !rh.linked_domains.includes(domainFilter)
      ) {
        return false;
      }
      if (only3PlusDomains && rh.linked_domains.length < 3) {
        return false;
      }
      if (onlyMultiOrigin && rh.origin_domains.length < 2) {
        return false;
      }
      if (!q) return true;
      const hay = [
        rh.topic,
        rh.why_interesting,
        ...rh.alternate_topics,
        ...rh.shared_keywords,
        ...rh.suggested_next_sources,
        ...rh.linked_entity_ids,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (leadSort === "domains") {
        if (b.linked_domains.length !== a.linked_domains.length) {
          return b.linked_domains.length - a.linked_domains.length;
        }
        return b.connectivity_score - a.connectivity_score;
      }
      if (leadSort === "connectivity") {
        return b.connectivity_score - a.connectivity_score;
      }
      if (leadSort === "members") {
        if (b.member_lead_count !== a.member_lead_count) {
          return b.member_lead_count - a.member_lead_count;
        }
        return b.connectivity_score - a.connectivity_score;
      }
      return a.topic.localeCompare(b.topic);
    });
  }, [rabbitHoles, domainFilter, query, only3PlusDomains, onlyMultiOrigin, leadSort]);

  // Expand the top 2 leads by default once loaded
  useEffect(() => {
    if (rabbitHoles && expandedLeadIds.size === 0 && rabbitHoles.rabbit_holes.length > 0) {
      setExpandedLeadIds(
        new Set(rabbitHoles.rabbit_holes.slice(0, 2).map((r) => r.id))
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rabbitHoles]);

  const toggleLeadExpanded = (id: string) => {
    setExpandedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!rabbitHoles) {
    return <LoadingState label="Loading 98 rabbit-hole clusters & 47 deep dives…" />;
  }

  const { stats } = rabbitHoles;
  const maxLinked = Math.max(
    1,
    ...ALL_DOMAIN_IDS.map((d) => stats.by_domain[d]?.clusters_linked || 0)
  );

  return (
    <div className="min-h-screen">
      {/* Observatory Hero */}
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
              <Telescope className="h-3.5 w-3.5" />
              Level-5 Recursive Cartography
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08]"
              style={{ color: "var(--ink-primary)" }}
            >
              Rabbit-Holes &amp; Recursive Deep Dives
            </h1>
            <p
              className="text-base sm:text-lg leading-relaxed max-w-2xl"
              style={{ color: "var(--ink-secondary)" }}
            >
              Cross-domain genealogies traced five levels deep—tracking how
              ideas migrate from ancient myths and channeled texts into modern
              lore, alongside ranked expansion leads for future archival waves.
            </p>
          </div>

          {/* Visual Stats Bar */}
          <div
            className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-fade-rise"
            style={{ animationDelay: "70ms" }}
          >
            {[
              {
                label: "Level-5 Deep Dives",
                value: stats.deep_dive_count,
                sub: "across all 15 domains",
                icon: Compass,
                accent: "var(--accent-brass)",
              },
              {
                label: "Expansion Leads",
                value: stats.grouped_cluster_count,
                sub: `consolidated from ${stats.raw_lead_count} raw`,
                icon: GitBranch,
                accent: "var(--accent-celestial)",
              },
              {
                label: "Multi-Domain Clusters",
                value: stats.clusters_linking_3plus_domains,
                sub: `${stats.multi_origin_clusters_count} multi-origin · 3+ domains`,
                icon: Network,
                accent: "var(--accent-celadon)",
              },
              {
                label: "Discovered Sources",
                value: totalDiscoveredSources,
                sub: `surfaced in ${stats.deep_dive_count} dives`,
                icon: BookOpen,
                accent: "var(--accent-terracotta)",
              },
            ].map((card) => (
              <div key={card.label} className="archive-card p-4 sm:p-5 space-y-1.5">
                <div
                  className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-widest"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <span>{card.label}</span>
                  <card.icon className="h-3.5 w-3.5" style={{ color: card.accent }} />
                </div>
                <div
                  className="font-display text-3xl sm:text-4xl font-semibold tabular-nums leading-none"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {card.value}
                </div>
                <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  {card.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Domain Connectivity Bar Strip */}
          <div className="mt-6 archive-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span
                className="font-mono-code text-[10px] uppercase tracking-[0.18em] font-semibold"
                style={{ color: "var(--ink-muted)" }}
              >
                Cross-Domain Lead Linkage by Domain (Click to Filter)
              </span>
              {domainFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setDomainFilter("all")}
                  className="font-mono-code text-[10px] uppercase tracking-wider cursor-pointer hover:underline"
                  style={{ color: "var(--accent-brass)" }}
                >
                  Clear domain filter
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {ALL_DOMAIN_IDS.map((domId) => {
                const dStat = stats.by_domain[domId];
                const ddCount = rabbitHoles.deep_dives.filter(
                  (d) => d.domain_id === domId
                ).length;
                const linkedCount = dStat?.clusters_linked || 0;
                const active = domainFilter === domId;
                const pct = Math.round((linkedCount / maxLinked) * 100);
                const accent = DOMAIN_ACCENTS[domId];

                return (
                  <button
                    key={domId}
                    type="button"
                    onClick={() => setDomainFilter(active ? "all" : domId)}
                    className="rounded-lg border p-2.5 text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? "var(--bg-surface-elevated)"
                        : "var(--bg-surface-subtle)",
                      borderColor: active ? accent : "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: accent }}
                      />
                      <span
                        className="font-mono-code text-[10px] tabular-nums"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {activeTab === "deep-dives" ? `${ddCount} dives` : `${linkedCount} links`}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 text-[11px] font-medium truncate"
                      style={{ color: active ? "var(--ink-primary)" : "var(--ink-secondary)" }}
                    >
                      {DOMAIN_SHORT_LABELS[domId]}
                    </div>
                    <div
                      className="mt-1.5 h-1 rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--bg-canvas)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: accent,
                          opacity: active ? 1 : 0.72,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main Tabbed Workspace */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-6">
        {/* Tabs + Search + Sort Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Tab Switcher */}
          <div
            className="inline-flex rounded-xl border p-1 self-start"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab("deep-dives")}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-mono-code uppercase tracking-wider font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  activeTab === "deep-dives"
                    ? "var(--bg-surface-elevated)"
                    : "transparent",
                color:
                  activeTab === "deep-dives"
                    ? "var(--accent-brass)"
                    : "var(--ink-secondary)",
                boxShadow:
                  activeTab === "deep-dives" ? "var(--shadow-card)" : "none",
              }}
            >
              <Compass className="h-3.5 w-3.5" />
              Level-5 Deep Dives ({filteredDeepDives.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("leads")}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-mono-code uppercase tracking-wider font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  activeTab === "leads"
                    ? "var(--bg-surface-elevated)"
                    : "transparent",
                color:
                  activeTab === "leads"
                    ? "var(--accent-brass)"
                    : "var(--ink-secondary)",
                boxShadow:
                  activeTab === "leads" ? "var(--shadow-card)" : "none",
              }}
            >
              <Layers className="h-3.5 w-3.5" />
              Expansion Leads ({filteredLeads.length})
            </button>
          </div>

          {/* Search & Lead Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {activeTab === "leads" && (
              <>
                <button
                  type="button"
                  onClick={() => setOnly3PlusDomains((v) => !v)}
                  className="rounded-full border px-3 py-1.5 font-mono-code text-[11px] cursor-pointer transition-colors"
                  style={{
                    backgroundColor: only3PlusDomains
                      ? "var(--accent-celadon-soft)"
                      : "var(--bg-surface)",
                    borderColor: only3PlusDomains
                      ? "var(--accent-celadon)"
                      : "var(--border-hairline)",
                    color: only3PlusDomains
                      ? "var(--accent-celadon)"
                      : "var(--ink-secondary)",
                  }}
                >
                  3+ Domains Only
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyMultiOrigin((v) => !v)}
                  className="rounded-full border px-3 py-1.5 font-mono-code text-[11px] cursor-pointer transition-colors"
                  style={{
                    backgroundColor: onlyMultiOrigin
                      ? "var(--accent-celestial-soft)"
                      : "var(--bg-surface)",
                    borderColor: onlyMultiOrigin
                      ? "var(--accent-celestial)"
                      : "var(--border-hairline)",
                    color: onlyMultiOrigin
                      ? "var(--accent-celestial)"
                      : "var(--ink-secondary)",
                  }}
                >
                  Multi-Origin ({stats.multi_origin_clusters_count})
                </button>
                <select
                  aria-label="Sort expansion leads"
                  value={leadSort}
                  onChange={(e) => setLeadSort(e.target.value as LeadSort)}
                  className="rounded-lg border px-3 py-1.5 font-mono-code text-[11px] cursor-pointer focus:outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-primary)",
                  }}
                >
                  <option value="domains">Sort: Linked Domains</option>
                  <option value="connectivity">Sort: Connectivity Score</option>
                  <option value="members">Sort: Merged Leads</option>
                  <option value="alpha">Sort: Topic A–Z</option>
                </select>
              </>
            )}

            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{ color: "var(--ink-muted)" }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  activeTab === "deep-dives"
                    ? "Search deep dives & sources…"
                    : "Search leads, keywords, notes…"
                }
                className="w-full rounded-lg border pl-9 pr-8 py-2 text-sm focus:outline-none"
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
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active Domain Filter Chips Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDomainFilter("all")}
            className="rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor:
                domainFilter === "all"
                  ? "var(--accent-brass-soft)"
                  : "var(--bg-surface)",
              borderColor:
                domainFilter === "all"
                  ? "var(--border-strong)"
                  : "var(--border-hairline)",
              color:
                domainFilter === "all"
                  ? "var(--accent-brass)"
                  : "var(--ink-secondary)",
            }}
          >
            All Domains
          </button>
          {ALL_DOMAIN_IDS.map((domId) => {
            const active = domainFilter === domId;
            return (
              <button
                key={domId}
                type="button"
                onClick={() => setDomainFilter(active ? "all" : domId)}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: active
                    ? "var(--bg-surface-elevated)"
                    : "var(--bg-surface)",
                  borderColor: active
                    ? DOMAIN_ACCENTS[domId]
                    : "var(--border-hairline)",
                  color: active ? "var(--ink-primary)" : "var(--ink-secondary)",
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: DOMAIN_ACCENTS[domId] }}
                />
                {DOMAIN_SHORT_LABELS[domId]}
              </button>
            );
          })}
        </div>

        {/* TAB 1: 47 Level-5 Deep Dives */}
        {activeTab === "deep-dives" && (
          <>
            {filteredDeepDives.length === 0 ? (
              <div className="archive-card p-12 text-center space-y-2">
                <p className="font-display text-2xl">No deep dives match this filter</p>
                <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
                  Adjust the domain chip or clear your search query.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredDeepDives.map((dd, idx) => (
                  <article
                    key={dd.id}
                    className="archive-card p-6 flex flex-col justify-between gap-5 animate-fade-rise"
                    style={{
                      animationDelay: `${Math.min(idx * 20, 200)}ms`,
                      borderTopWidth: "2px",
                      borderTopColor: DOMAIN_ACCENTS[dd.domain_id],
                    }}
                  >
                    <div className="space-y-3.5">
                      {/* Header Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="rounded border px-2 py-0.5 font-mono-code text-[10px] font-semibold uppercase tracking-wider"
                            style={{
                              borderColor: "var(--border-strong)",
                              backgroundColor: "var(--accent-brass-soft)",
                              color: "var(--accent-brass)",
                            }}
                          >
                            Level {dd.level}
                          </span>
                          <DomainPill domainId={dd.domain_id} />
                        </div>
                        <span
                          className="font-mono-code text-[10px] opacity-75"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {dd.id}
                        </span>
                      </div>

                      {/* Title & Summary */}
                      <h2
                        className="font-display text-2xl font-semibold leading-snug"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {dd.title}
                      </h2>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {dd.summary}
                      </p>

                      {/* Newly Discovered Sources */}
                      {dd.newly_discovered_sources.length > 0 && (
                        <div
                          className="rounded-lg border p-3.5 space-y-2"
                          style={{
                            backgroundColor: "var(--bg-surface-subtle)",
                            borderColor: "var(--border-subtle)",
                          }}
                        >
                          <div
                            className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                            style={{ color: "var(--accent-brass)" }}
                          >
                            <BookOpen className="h-3 w-3" />
                            Newly Discovered Sources ({dd.newly_discovered_sources.length})
                          </div>
                          <ul className="space-y-1.5">
                            {dd.newly_discovered_sources.map((src, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-start gap-2 text-xs leading-relaxed"
                                style={{ color: "var(--ink-secondary)" }}
                              >
                                <span
                                  className="mt-1.5 h-1 w-1 rounded-full shrink-0"
                                  style={{ backgroundColor: "var(--accent-brass)" }}
                                />
                                <span>{src}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Footer: Cross-Domain Links + Entities */}
                    <div
                      className="space-y-3 pt-3.5 border-t"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      {dd.linked_domains.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="font-mono-code text-[10px] uppercase tracking-wider mr-1"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            Bridges:
                          </span>
                          {dd.linked_domains.map((dom) => (
                            <DomainPill key={dom} domainId={dom} />
                          ))}
                        </div>
                      )}
                      {dd.linked_entity_ids.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 font-mono-code text-[10px] uppercase tracking-wider mr-1"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            <Sparkles className="h-3 w-3" style={{ color: "var(--accent-celestial)" }} />
                            Entities:
                          </span>
                          {dd.linked_entity_ids.map((eid) => (
                            <EntityChip key={eid} entityId={eid} />
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB 2: 98 Grouped Expansion Leads */}
        {activeTab === "leads" && (
          <div className="space-y-3">
            {filteredLeads.length === 0 ? (
              <div className="archive-card p-12 text-center space-y-2">
                <p className="font-display text-2xl">No expansion leads match this filter</p>
                <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
                  Try toggling off the multi-domain filters or clearing your search query.
                </p>
              </div>
            ) : (
              filteredLeads.map((lead) => {
                const expanded = expandedLeadIds.has(lead.id);
                const whySegments = parseWhyInteresting(lead.why_interesting);
                const canonicalSuggestions = lead.suggested_next_sources.filter(
                  isCanonicalSourceId
                );
                const noteSuggestions = lead.suggested_next_sources.filter(
                  (s) => !isCanonicalSourceId(s)
                );

                return (
                  <div key={lead.id} className="archive-card overflow-hidden">
                    {/* Summary Header Button */}
                    <button
                      type="button"
                      onClick={() => toggleLeadExpanded(lead.id)}
                      className="w-full text-left p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition-colors hover:bg-[var(--bg-surface-elevated)]/40"
                    >
                      <div className="space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-semibold tabular-nums"
                            style={{
                              borderColor:
                                lead.linked_domains.length >= 3
                                  ? "color-mix(in srgb, var(--accent-celadon) 42%, transparent)"
                                  : "var(--border-strong)",
                              backgroundColor:
                                lead.linked_domains.length >= 3
                                  ? "var(--accent-celadon-soft)"
                                  : "var(--accent-brass-soft)",
                              color:
                                lead.linked_domains.length >= 3
                                  ? "var(--accent-celadon)"
                                  : "var(--accent-brass)",
                            }}
                          >
                            <Network className="h-3 w-3" />
                            {lead.linked_domains.length} domains
                          </span>
                          <span
                            className="rounded-full border px-2 py-0.5 font-mono-code text-[10px] tabular-nums"
                            style={{
                              borderColor: "var(--border-hairline)",
                              backgroundColor: "var(--bg-surface-subtle)",
                              color: "var(--ink-secondary)",
                            }}
                          >
                            Score {lead.connectivity_score}
                          </span>
                          {lead.member_lead_count > 1 && (
                            <span
                              className="rounded-full border px-2 py-0.5 font-mono-code text-[10px] tabular-nums"
                              style={{
                                borderColor:
                                  "color-mix(in srgb, var(--accent-celestial) 35%, transparent)",
                                backgroundColor: "var(--accent-celestial-soft)",
                                color: "var(--accent-celestial)",
                              }}
                            >
                              {lead.member_lead_count} merged leads
                            </span>
                          )}
                        </div>

                        <h3
                          className="font-display text-xl sm:text-2xl font-semibold leading-snug"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {lead.topic}
                        </h3>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {lead.linked_domains.map((dom) => (
                            <DomainPill key={dom} domainId={dom} />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                        <div
                          className="hidden sm:flex items-center gap-3 font-mono-code text-[11px] tabular-nums"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          <span>{lead.linked_source_ids.length} src</span>
                          <span>{lead.linked_entity_ids.length} ent</span>
                        </div>
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-full border"
                          style={{
                            borderColor: "var(--border-hairline)",
                            color: "var(--accent-brass)",
                          }}
                        >
                          {expanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </div>
                    </button>

                    {/* Expanded Details */}
                    {expanded && (
                      <div
                        className="border-t p-5 sm:p-6 space-y-5"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface-subtle)",
                        }}
                      >
                        {/* Alternate merged topics */}
                        {lead.alternate_topics.length > 0 && (
                          <div className="space-y-1.5">
                            <div
                              className="font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              Merged Sub-Topics ({lead.alternate_topics.length})
                            </div>
                            <ul className="space-y-1">
                              {lead.alternate_topics.map((alt, ai) => (
                                <li
                                  key={ai}
                                  className="text-xs leading-relaxed flex items-start gap-2"
                                  style={{ color: "var(--ink-secondary)" }}
                                >
                                  <span style={{ color: "var(--accent-brass)" }}>→</span>
                                  <span>{alt}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Why This Bridges Traditions (Parsed per Domain!) */}
                        {whySegments.length > 0 && (
                          <div className="space-y-2.5">
                            <div
                              className="font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                              style={{ color: "var(--accent-brass)" }}
                            >
                              Why This Bridges Traditions
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {whySegments.map((seg, si) => (
                                <div
                                  key={si}
                                  className="rounded-lg border p-3.5 space-y-2"
                                  style={{
                                    backgroundColor: "var(--bg-surface)",
                                    borderColor: "var(--border-subtle)",
                                  }}
                                >
                                  {seg.domainId && (
                                    <DomainPill domainId={seg.domainId} />
                                  )}
                                  <p
                                    className="text-xs sm:text-[13px] leading-relaxed"
                                    style={{ color: "var(--ink-secondary)" }}
                                  >
                                    {seg.text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Suggested Next Sources */}
                        {lead.suggested_next_sources.length > 0 && (
                          <div className="space-y-2.5">
                            <div
                              className="font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                              style={{ color: "var(--accent-celadon)" }}
                            >
                              Suggested Next Sources for Future Waves
                            </div>
                            {canonicalSuggestions.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {canonicalSuggestions.map((sid) => (
                                  <CitationChip key={sid} sourceId={sid} />
                                ))}
                              </div>
                            )}
                            {noteSuggestions.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {noteSuggestions.map((note, ni) => (
                                  <span
                                    key={ni}
                                    className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs"
                                    style={{
                                      borderColor: "var(--border-hairline)",
                                      backgroundColor: "var(--bg-surface)",
                                      color: "var(--ink-secondary)",
                                    }}
                                  >
                                    <Compass
                                      className="h-3 w-3 shrink-0"
                                      style={{ color: "var(--accent-celadon)" }}
                                    />
                                    {note}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Linked Entities & Shared Keywords */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                          {lead.linked_entity_ids.length > 0 && (
                            <div className="space-y-2">
                              <div
                                className="font-mono-code text-[10px] uppercase tracking-widest"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                Linked Entities ({lead.linked_entity_ids.length})
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {lead.linked_entity_ids.map((eid) => (
                                  <EntityChip key={eid} entityId={eid} />
                                ))}
                              </div>
                            </div>
                          )}

                          {lead.shared_keywords.length > 0 && (
                            <div className="space-y-2">
                              <div
                                className="font-mono-code text-[10px] uppercase tracking-widest"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                Shared Keywords
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {lead.shared_keywords.map((kw) => (
                                  <span
                                    key={kw}
                                    className="rounded px-2 py-0.5 font-mono-code text-[10px]"
                                    style={{
                                      backgroundColor: "var(--bg-surface-elevated)",
                                      color: "var(--ink-secondary)",
                                    }}
                                  >
                                    #{kw}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default RabbitHolesPage;
