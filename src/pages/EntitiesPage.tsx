import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Layers, RotateCcw, Search, Sparkles } from "lucide-react";
import { useData } from "../context/DataContext";
import { DomainPill } from "../components/DomainPill";
import { LoadingState } from "../components/LoadingState";
import { DOMAIN_SHORT_LABELS, type DomainId } from "../types/data";

const PAGE_SIZE = 48;

export function EntitiesPage() {
  const { entities, loadEntities, openEntity } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q") || "";
  const domainFilter: DomainId | "all" =
    (searchParams.get("domain") as DomainId | null) || "all";
  const typeFilter = searchParams.get("type") || "all";
  const minDomains = Math.max(1, Number(searchParams.get("minDomains") || "1") || 1);
  const dossierOnly = searchParams.get("dossier") === "1";

  const [sortBy, setSortBy] = useState<"connectivity" | "claims" | "sources" | "name">(
    "connectivity"
  );
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const handledIdRef = useRef<string | null>(null);

  useEffect(() => {
    void loadEntities();
  }, [loadEntities]);

  // If ?id=ent-... is present in URL, wait until entities load, open its dossier,
  // and consume the parameter so closing the drawer doesn't re-open it.
  useEffect(() => {
    const targetId = searchParams.get("id");
    if (!targetId) {
      handledIdRef.current = null;
      return;
    }
    if (!entities || handledIdRef.current === targetId) return;
    handledIdRef.current = targetId;
    openEntity(targetId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("id");
        return next;
      },
      { replace: true }
    );
  }, [searchParams, entities, openEntity, setSearchParams]);

  // Reset pagination whenever filter query params change
  const filterKey = `${query}|${domainFilter}|${typeFilter}|${minDomains}|${dossierOnly}`;
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterKey]);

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
    });

  const setTypeFilter = (val: string) =>
    updateParams((next) => {
      if (val !== "all") next.set("type", val);
      else next.delete("type");
    });

  const setMinDomains = (val: number) =>
    updateParams((next) => {
      if (val > 1) next.set("minDomains", String(val));
      else next.delete("minDomains");
    });

  const toggleDossierOnly = () =>
    updateParams((next) => {
      if (next.get("dossier") === "1") next.delete("dossier");
      else next.set("dossier", "1");
    });

  const entityTypes = useMemo(() => {
    if (!entities) return [];
    return Object.entries(entities.stats.by_entity_type)
      .map(([type, counts]) => ({ type, count: counts.deduplicated }))
      .sort((a, b) => b.count - a.count);
  }, [entities]);

  const filteredEntities = useMemo(() => {
    if (!entities) return [];
    const q = query.trim().toLowerCase();

    const list = entities.entities.filter((e) => {
      if (domainFilter !== "all" && !e.domains.includes(domainFilter)) return false;
      if (typeFilter !== "all" && e.entity_type !== typeFilter) return false;
      if (e.domains.length < minDomains) return false;
      if (dossierOnly && !e.has_dossier) return false;
      if (q) {
        const match =
          e.name.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          e.aliases.some((a) => a.toLowerCase().includes(q)) ||
          e.brief_description.toLowerCase().includes(q) ||
          (e.origin_or_realm && e.origin_or_realm.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "connectivity") {
        if (b.domains.length !== a.domains.length) return b.domains.length - a.domains.length;
        if (b.cross_domain_score !== a.cross_domain_score) {
          return b.cross_domain_score - a.cross_domain_score;
        }
        return b.linked_claim_ids.length - a.linked_claim_ids.length;
      }
      if (sortBy === "claims") {
        if (b.linked_claim_ids.length !== a.linked_claim_ids.length) {
          return b.linked_claim_ids.length - a.linked_claim_ids.length;
        }
        return b.linked_source_ids.length - a.linked_source_ids.length;
      }
      if (sortBy === "sources") {
        return b.linked_source_ids.length - a.linked_source_ids.length;
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [entities, query, domainFilter, typeFilter, minDomains, dossierOnly, sortBy]);

  const resetFilters = () => {
    updateParams((next) => {
      next.delete("q");
      next.delete("domain");
      next.delete("type");
      next.delete("minDomains");
      next.delete("dossier");
    });
  };

  const hasFilters =
    Boolean(query.trim()) ||
    domainFilter !== "all" ||
    typeFilter !== "all" ||
    minDomains > 1 ||
    dossierOnly;

  if (!entities) {
    return <LoadingState label="Loading canonical entities & dossiers…" />;
  }

  const displayed = filteredEntities.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-6 animate-fade-rise">
      {/* Header */}
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="space-y-1.5">
          <div
            className="font-mono-code text-[11px] uppercase tracking-[0.16em]"
            style={{ color: "var(--accent-celestial)" }}
          >
            Entity Seed Graph &amp; Wave-2 Dossiers
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Entities &amp; Concepts Encyclopedia
          </h1>
          <p className="text-sm max-w-2xl" style={{ color: "var(--ink-secondary)" }}>
            Explore {entities.stats.total_entities} deduplicated figures, purported
            civilizations, realms, researchers, and cosmological concepts—including{" "}
            {entities.stats.enriched_dossiers} full cross-domain dossiers and{" "}
            {entities.stats.spanning_2plus_domains} multi-domain bridges.
          </p>
        </div>

        <div
          className="rounded-md border px-3 py-1.5 font-mono-code text-xs"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
            color: "var(--ink-primary)",
          }}
        >
          Showing <strong style={{ color: "var(--accent-brass)" }}>{filteredEntities.length}</strong> of{" "}
          {entities.entities.length}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="archive-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4 relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, alias, realm, or ent-* ID…"
              className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by entity type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="all">All Entity Types ({entityTypes.length})</option>
              {entityTypes.map((et) => (
                <option key={et.type} value={et.type}>
                  {et.type.replace(/_/g, " ")} ({et.count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as DomainId | "all")}
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="all">All Domains</option>
              {(Object.entries(DOMAIN_SHORT_LABELS) as [DomainId | "cross-domain", string][])
                .filter(([k]) => k !== "cross-domain")
                .map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort entities"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full min-w-[168px] whitespace-nowrap rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="connectivity">Sort: Cross-Domain</option>
              <option value="claims">Sort: Most Claims</option>
              <option value="sources">Sort: Most Sources</option>
              <option value="name">Sort: Name A–Z</option>
            </select>
          </div>
        </div>

        {/* Connectivity pills + Dossier toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { min: 1, label: "All Entities" },
              { min: 2, label: `2+ Domains (${entities.stats.spanning_2plus_domains})` },
              { min: 4, label: `4+ Domains (${entities.stats.spanning_4plus_domains})` },
            ].map((opt) => (
              <button
                key={opt.min}
                type="button"
                onClick={() => setMinDomains(opt.min)}
                className="rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors"
                style={{
                  borderColor:
                    minDomains === opt.min ? "var(--accent-brass)" : "var(--border-hairline)",
                  backgroundColor:
                    minDomains === opt.min ? "var(--accent-brass-soft)" : "transparent",
                  color:
                    minDomains === opt.min ? "var(--accent-brass)" : "var(--ink-secondary)",
                }}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              onClick={toggleDossierOnly}
              className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors"
              style={{
                borderColor: dossierOnly ? "var(--accent-celestial)" : "var(--border-hairline)",
                backgroundColor: dossierOnly ? "var(--accent-celestial-soft)" : "transparent",
                color: dossierOnly ? "var(--accent-celestial)" : "var(--ink-secondary)",
              }}
            >
              <Layers className="h-3.5 w-3.5" />
              Enriched Dossiers Only ({entities.stats.enriched_dossiers})
            </button>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-secondary)",
              }}
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {filteredEntities.length === 0 ? (
        <div className="archive-card py-16 px-6 text-center space-y-3">
          <p className="font-display text-2xl">No entities match your filter</p>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--accent-brass-soft)",
              color: "var(--accent-brass)",
            }}
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayed.map((ent) => (
            <button
              key={ent.id}
              type="button"
              onClick={() => openEntity(ent.id)}
              className="archive-card archive-card-interactive p-5 text-left flex flex-col justify-between gap-3.5 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-code text-[10px] uppercase tracking-wider"
                    style={{ color: "var(--accent-celestial)" }}
                  >
                    {ent.entity_type.replace(/_/g, " ")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ent.has_dossier && (
                      <span
                        className="rounded border px-1.5 py-0.5 font-mono-code text-[10px]"
                        style={{
                          borderColor: "color-mix(in srgb, var(--accent-brass) 35%, transparent)",
                          backgroundColor: "var(--accent-brass-soft)",
                          color: "var(--accent-brass)",
                        }}
                      >
                        Dossier
                      </span>
                    )}
                    <span
                      className="inline-flex items-center gap-0.5 font-mono-code text-[10px]"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      <Sparkles className="h-3 w-3" style={{ color: "var(--accent-brass)" }} />
                      {ent.domains.length}d
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-semibold leading-snug" style={{ color: "var(--ink-primary)" }}>
                    {ent.name}
                  </h2>
                  {ent.aliases.length > 0 && (
                    <p className="text-[11px] truncate mt-0.5" style={{ color: "var(--ink-muted)" }}>
                      {ent.aliases.slice(0, 3).join(" · ")}
                    </p>
                  )}
                </div>

                <p className="text-xs leading-relaxed line-clamp-3" style={{ color: "var(--ink-secondary)" }}>
                  {ent.detailed_profile || ent.brief_description}
                </p>

                <div className="flex flex-wrap gap-1 pt-0.5">
                  {ent.domains.slice(0, 4).map((d) => (
                    <DomainPill key={d} domainId={d} />
                  ))}
                  {ent.domains.length > 4 && (
                    <span className="font-mono-code text-[10px] self-center px-1" style={{ color: "var(--ink-muted)" }}>
                      +{ent.domains.length - 4}
                    </span>
                  )}
                </div>
              </div>

              <div
                className="flex items-center justify-between border-t pt-3 font-mono-code text-[10px]"
                style={{ borderColor: "var(--border-subtle)", color: "var(--ink-muted)" }}
              >
                <span>
                  {ent.linked_source_ids.length} sources · {ent.linked_claim_ids.length} claims
                </span>
                <span style={{ color: "var(--accent-brass)" }}>Open Dossier →</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {visibleCount < filteredEntities.length && (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="rounded-lg border px-6 py-2.5 text-sm font-medium cursor-pointer hover:brightness-110"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--accent-brass)",
            }}
          >
            Load more entities ({filteredEntities.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
