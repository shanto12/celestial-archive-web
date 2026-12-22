import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Search,
  Users,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import {
  DOMAIN_SHORT_LABELS,
  type BeingsData,
  type DomainId,
} from "../../types/data";

type TabKey = "channeled" | "masters" | "nhi" | "people" | "sessions";

const TAB_ORDER: TabKey[] = ["channeled", "masters", "nhi", "people", "sessions"];

const TAB_META: Record<TabKey, { label: string; short: string; blurb: string; subLabel: string }> = {
  channeled: {
    label: "Channeled Beings",
    short: "Channeled Beings",
    blurb:
      "Collectives, entities and voices that purportedly speak through human channelers — with claimed origin, mediums, teachings, alleged alignment and critical caveats.",
    subLabel: "Category",
  },
  masters: {
    label: "Ascended Masters, Angels & Deities",
    short: "Masters & Angels",
    blurb:
      "Ascended masters, angelic and adversarial hosts, and mythic deities or archetypes — traced to their traditions, texts and channeled lineages.",
    subLabel: "Category",
  },
  nhi: {
    label: "NHI Species & Civilizations",
    short: "NHI & Civilizations",
    blurb:
      "Reported non-human species, star alliances, lost and hidden civilizations — with witness accounts, alleged intent and the debates around them.",
    subLabel: "Category",
  },
  people: {
    label: "People: Channelers, Viewers & Researchers",
    short: "People",
    blurb:
      "The humans behind the corpus: channelers, remote viewers, regressionists, contactees, whistleblowers, scholars and media hosts.",
    subLabel: "Role",
  },
  sessions: {
    label: "Landmark Sessions & Encounters",
    short: "Landmark Sessions",
    blurb:
      "Pivotal channeling sessions, remote-viewing sessions, hearings, declassified reports, regression cases and Q&A transcripts, with dates and participants.",
    subLabel: "Session Type",
  },
};

const SUB_LABELS: Record<string, string> = {
  channeled_being: "Channeled Beings",
  ascended_master: "Ascended Masters",
  angel: "Angels",
  fallen_angel_or_adversary: "Fallen Angels & Adversaries",
  mythic_deity_or_archetype: "Deities & Archetypes",
  nhi_species: "NHI Species",
  star_alliance: "Star Alliances",
  lost_civilization: "Lost Civilizations",
  hidden_or_interdimensional_civ: "Hidden / Interdimensional",
  channeler: "Channelers",
  researcher_or_scholar: "Researchers & Scholars",
  mystic_or_esotericist: "Mystics & Esotericists",
  contactee: "Contactees",
  remote_viewer: "Remote Viewers",
  regressionist: "Regressionists",
  uap_whistleblower: "UAP Whistleblowers",
  media_host: "Media Hosts",
  channeling_session: "Channeling Sessions",
  uap_encounter_or_hearing: "UAP Encounters & Hearings",
  declassified_report: "Declassified / Published Reports",
  regression_or_nde_case: "Regression & NDE Cases",
  remote_viewing_session: "Remote-Viewing Sessions",
  online_qa_transcript: "Online Q&A Transcripts",
};

function subLabel(key: string): string {
  return (
    SUB_LABELS[key] ||
    key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

interface RecordModel {
  id: string;
  title: string;
  aliases: string[];
  subKey: string;
  domain: DomainId;
  badge?: string;
  facts: { label: string; value: string }[];
  prose: { label: string; text: string }[];
  lists: { label: string; items: string[] }[];
  caveat?: string;
  sourceIds: string[];
  entityId?: string | null;
  hay: string;
}

function hayOf(parts: (string | string[] | undefined | null)[]): string {
  return parts
    .flatMap((p) => (Array.isArray(p) ? p : [p]))
    .filter((p): p is string => typeof p === "string" && p.length > 0)
    .join(" ")
    .toLowerCase();
}

function buildModels(data: BeingsData): Record<TabKey, RecordModel[]> {
  const channeled: RecordModel[] = data.channeled_beings.map((r) => ({
    id: r.id,
    title: r.name,
    aliases: r.aliases ?? [],
    subKey: r.category,
    domain: r.domain_id,
    badge: r.active_years || undefined,
    facts: [
      { label: "Claimed Origin / Density", value: r.claimed_origin_or_density },
      { label: "Alleged Alignment", value: r.alleged_alignment },
    ],
    prose: [{ label: "Core Teachings", text: r.core_teachings }],
    lists: [
      { label: "Channelers / Mediums", items: r.channelers_or_mediums ?? [] },
      { label: "Key Works", items: r.key_works ?? [] },
    ],
    caveat: r.caveats,
    sourceIds: r.source_ids ?? [],
    entityId: r.entity_id,
    hay: hayOf([r.name, r.aliases, r.claimed_origin_or_density, r.channelers_or_mediums, r.active_years, r.key_works, r.core_teachings, r.alleged_alignment, r.caveats]),
  }));

  const masters: RecordModel[] = data.ascended_masters_angels.map((r) => ({
    id: r.id,
    title: r.name,
    aliases: r.aliases ?? [],
    subKey: r.category,
    domain: r.domain_id,
    facts: [
      { label: "Tradition / Origin", value: r.tradition_or_origin },
      { label: "Alleged Alignment", value: r.alleged_alignment },
    ],
    prose: [{ label: "Role & Domain", text: r.role_and_domain }],
    lists: [{ label: "Channels / Texts", items: r.associated_channels_or_texts ?? [] }],
    caveat: r.caveats,
    sourceIds: r.source_ids ?? [],
    entityId: r.entity_id,
    hay: hayOf([r.name, r.aliases, r.tradition_or_origin, r.associated_channels_or_texts, r.role_and_domain, r.alleged_alignment, r.caveats]),
  }));

  const nhi: RecordModel[] = data.nhi_species_civilizations.map((r) => ({
    id: r.id,
    title: r.name,
    aliases: r.aliases ?? [],
    subKey: r.category,
    domain: r.domain_id,
    facts: [{ label: "Claimed Origin", value: r.claimed_origin }],
    prose: [
      { label: "Reported Appearance & Traits", text: r.reported_appearance_and_traits },
      { label: "Alleged Intent & Debates", text: r.alleged_intent_and_debates },
    ],
    lists: [{ label: "Key Witnesses / Sources", items: r.key_witnesses_or_sources ?? [] }],
    sourceIds: r.source_ids ?? [],
    entityId: r.entity_id,
    hay: hayOf([r.name, r.aliases, r.claimed_origin, r.reported_appearance_and_traits, r.alleged_intent_and_debates, r.key_witnesses_or_sources]),
  }));

  const people: RecordModel[] = data.people.map((r) => ({
    id: r.id,
    title: r.name,
    aliases: [],
    subKey: r.role,
    domain: r.primary_domain || r.domain_id,
    badge: r.lifespan_or_active || undefined,
    facts: [],
    prose: [{ label: "Biography", text: r.bio_summary }],
    lists: [
      { label: "Associated Beings / Topics", items: r.associated_beings_or_topics ?? [] },
      { label: "Key Works", items: r.key_works ?? [] },
    ],
    sourceIds: r.source_ids ?? [],
    entityId: r.entity_id,
    hay: hayOf([r.name, r.role, subLabel(r.role), r.lifespan_or_active, r.associated_beings_or_topics, r.key_works, r.bio_summary]),
  }));

  const sessions: RecordModel[] = data.landmark_sessions.map((r) => ({
    id: r.id,
    title: r.title,
    aliases: [],
    subKey: r.session_type,
    domain: r.domain_id,
    badge: r.date || undefined,
    facts: [],
    prose: [{ label: "Key Revelations & Claims", text: r.key_revelations_or_claims }],
    lists: [{ label: "Participants", items: r.participants ?? [] }],
    sourceIds: r.source_ids ?? [],
    entityId: r.entity_id,
    hay: hayOf([r.title, r.date, r.participants, r.key_revelations_or_claims, subLabel(r.session_type)]),
  }));

  return { channeled, masters, nhi, people, sessions };
}

const PAGE_SIZE = 24;

function RecordCard({
  rec,
  tab,
  expanded,
  focused,
  onToggle,
}: {
  rec: RecordModel;
  tab: TabKey;
  expanded: boolean;
  focused: boolean;
  onToggle: () => void;
}) {
  const visibleSources = expanded ? rec.sourceIds : rec.sourceIds.slice(0, 3);
  const hiddenCount = rec.sourceIds.length - visibleSources.length;
  const accent = "var(--accent-brass)";

  return (
    <article
      id={`rec-${rec.id}`}
      className="archive-card p-5 space-y-3 flex flex-col scroll-mt-28"
      style={{
        borderColor: focused ? accent : undefined,
        boxShadow: focused ? "0 0 0 1px var(--accent-brass)" : undefined,
      }}
    >
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center rounded-full border px-2 py-0.5 font-mono-code text-[10px] uppercase tracking-wider"
            style={{
              borderColor: "color-mix(in srgb, var(--accent-brass) 36%, transparent)",
              backgroundColor: "var(--accent-brass-soft)",
              color: accent,
            }}
          >
            {subLabel(rec.subKey)}
          </span>
          <DomainPill domainId={rec.domain} />
          {rec.badge && (
            <span
              className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono-code text-[11px]"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-secondary)",
              }}
            >
              {tab === "sessions" && <CalendarDays className="h-3 w-3" />}
              {rec.badge}
            </span>
          )}
        </div>
        <h3 className="font-display text-xl font-semibold leading-snug">{rec.title}</h3>
        {rec.aliases.length > 0 && (
          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Also: {rec.aliases.join(" · ")}
          </p>
        )}
      </header>

      {rec.facts.filter((f) => f.value).length > 0 && (
        <dl className="space-y-1.5 text-sm">
          {rec.facts
            .filter((f) => f.value)
            .map((f) => (
              <div key={f.label}>
                <dt className="font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
                  {f.label}
                </dt>
                <dd style={{ color: "var(--ink-primary)" }}>{f.value}</dd>
              </div>
            ))}
        </dl>
      )}

      {rec.prose
        .filter((p) => p.text)
        .filter((_, idx) => expanded || idx === 0)
        .map((p) => (
          <div key={p.label}>
            <div className="font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
              {p.label}
            </div>
            <p
              className="text-sm leading-relaxed"
              style={{
                color: "var(--ink-secondary)",
                ...(expanded
                  ? {}
                  : {
                      display: "-webkit-box",
                      WebkitLineClamp: 4,
                      WebkitBoxOrient: "vertical" as const,
                      overflow: "hidden",
                    }),
              }}
            >
              {p.text}
            </p>
          </div>
        ))}

      {expanded &&
        rec.lists
          .filter((l) => l.items.length > 0)
          .map((l) => (
            <div key={l.label}>
              <div className="font-mono-code text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--ink-muted)" }}>
                {l.label}
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {l.items.map((item, i) => (
                  <li
                    key={`${item}-${i}`}
                    className="rounded border px-2 py-0.5 text-xs"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface-subtle)",
                      color: "var(--ink-secondary)",
                    }}
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}

      {expanded && rec.caveat && (
        <div
          className="rounded-lg border p-3 text-sm leading-relaxed flex gap-2"
          style={{
            borderColor: "color-mix(in srgb, var(--accent-terracotta) 30%, transparent)",
            backgroundColor: "var(--accent-terracotta-soft)",
            color: "var(--ink-primary)",
          }}
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--accent-terracotta)" }} />
          <div>
            <div className="font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--accent-terracotta)" }}>
              Caveats
            </div>
            {rec.caveat}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {rec.entityId && <EntityChip entityId={rec.entityId} />}
        {visibleSources.map((sid) => (
          <CitationChip key={sid} sourceId={sid} />
        ))}
        {hiddenCount > 0 && (
          <span className="font-mono-code text-[11px]" style={{ color: "var(--ink-muted)" }}>
            +{hiddenCount} more
          </span>
        )}
      </div>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
          style={{ color: accent }}
        >
          {expanded ? (
            <>
              Collapse record <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Full record <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
        {rec.entityId && (
          <Link
            to={`/graph?entities=${encodeURIComponent(rec.entityId)}&mode=entities`}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium hover:brightness-110"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--ink-primary)",
            }}
            title="Open this entity's network in the Knowledge Graph"
          >
            <GitBranch className="h-3.5 w-3.5" style={{ color: accent }} />
            Graph
          </Link>
        )}
      </footer>
    </article>
  );
}

export function BeingsPage() {
  const { beings, loadBeings, loadCatalog, loadEntities } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(PAGE_SIZE);
  const scrolledRef = useRef<string | null>(null);

  useEffect(() => {
    void loadBeings();
    void loadCatalog();
    void loadEntities();
  }, [loadBeings, loadCatalog, loadEntities]);

  const rawTab = searchParams.get("tab") as TabKey | null;
  const tab: TabKey = rawTab && TAB_ORDER.includes(rawTab) ? rawTab : "channeled";
  const query = searchParams.get("q") || "";
  const sub = searchParams.get("sub") || "all";
  const domain = searchParams.get("domain") || "all";
  const focusId = searchParams.get("id");

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "" || v === "all") next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { replace: true });
  };

  const models = useMemo(() => (beings ? buildModels(beings) : null), [beings]);
  const all = models ? models[tab] : [];

  const subCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of all) m.set(r.subKey, (m.get(r.subKey) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const domainCounts = useMemo(() => {
    const m = new Map<DomainId, number>();
    for (const r of all) m.set(r.domain, (m.get(r.domain) || 0) + 1);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [all]);

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = all.filter((r) => {
      if (sub !== "all" && r.subKey !== sub) return false;
      if (domain !== "all" && r.domain !== domain) return false;
      return terms.every((t) => r.hay.includes(t));
    });
    if (focusId) {
      const idx = list.findIndex((r) => r.id === focusId);
      if (idx > 0) return [list[idx], ...list.slice(0, idx), ...list.slice(idx + 1)];
      if (idx < 0) {
        const pinned = all.find((r) => r.id === focusId);
        if (pinned) return [pinned, ...list];
      }
    }
    return list;
  }, [all, sub, domain, query, focusId]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [tab, sub, domain, query]);

  // Deep-link focus: auto-expand + scroll to the requested record
  useEffect(() => {
    if (!focusId || !models) return;
    const key = `${tab}:${focusId}`;
    if (scrolledRef.current === key) return;
    if (!models[tab].some((r) => r.id === focusId)) return;
    scrolledRef.current = key;
    setExpandedIds((prev) => new Set(prev).add(focusId));
    requestAnimationFrame(() => {
      document.getElementById(`rec-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [focusId, tab, models]);

  if (!beings || !models) {
    return <LoadingState label="Opening the Beings & Sessions Encyclopedia…" />;
  }

  const stats = beings.stats;
  const tabCounts: Record<TabKey, number> = {
    channeled: stats.channeled_beings,
    masters: stats.ascended_masters_angels,
    nhi: stats.nhi_species_civilizations,
    people: stats.people,
    sessions: stats.landmark_sessions,
  };
  const meta = TAB_META[tab];
  const shown = filtered.slice(0, limit);
  const filtersActive = query !== "" || sub !== "all" || domain !== "all";

  const toggle = (id: string) =>
    setExpandedIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="animate-fade-rise">
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="border-b observatory-hero-bg" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-10 pb-8 space-y-4">
          <div
            className="inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 font-mono-code text-[11px] uppercase tracking-[0.14em]"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--accent-brass-soft)",
              color: "var(--accent-brass)",
            }}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{stats.total_records} Records</span>
            <span className="opacity-50">·</span>
            <span>5 Tabs</span>
            <span className="opacity-50">·</span>
            <span>{stats.unique_source_count} Cited Sources</span>
            <span className="opacity-50">·</span>
            <span>{stats.records_with_entity_link} Graph-Linked</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.06]">
            Beings, Masters, NHI &amp; Sessions Encyclopedia
          </h1>
          <p className="text-sm sm:text-base leading-relaxed max-w-4xl" style={{ color: "var(--ink-secondary)" }}>
            An exhaustive, source-cited directory of the entities, traditions, species, people and landmark events
            that populate the corpus. Entries record what is <em>claimed</em>, by whom, and where the evidence is
            thin — never a verdict on whether the being exists.
          </p>
        </div>
      </section>

      {/* ── TABS ─────────────────────────────────────────────────────────── */}
      <div
        className="sticky top-[60px] z-30 border-b backdrop-blur-md"
        style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--bg-glass)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-2.5">
          <div role="tablist" aria-label="Encyclopedia sections" className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {TAB_ORDER.map((key) => {
              const isActive = key === tab;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    const next = new URLSearchParams();
                    next.set("tab", key);
                    if (query) next.set("q", query);
                    setSearchParams(next, { replace: true });
                  }}
                  className="shrink-0 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs sm:text-[13px] font-medium transition-all cursor-pointer"
                  style={{
                    borderColor: isActive ? "var(--accent-brass)" : "var(--border-hairline)",
                    backgroundColor: isActive ? "var(--accent-brass-soft)" : "var(--bg-surface)",
                    color: isActive ? "var(--accent-brass)" : "var(--ink-secondary)",
                  }}
                >
                  {TAB_META[key].short}
                  <span className="font-mono-code text-[10px] opacity-75">{tabCounts[key]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">
            {meta.label}{" "}
            <span className="font-mono-code text-base font-normal" style={{ color: "var(--ink-muted)" }}>
              ({tabCounts[tab]})
            </span>
          </h2>
          <p className="text-sm max-w-4xl" style={{ color: "var(--ink-secondary)" }}>
            {meta.blurb}
          </p>
        </div>

        {/* Filters */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--ink-muted)" }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => updateParams({ q: e.target.value, id: null })}
                placeholder={`Search ${meta.short.toLowerCase()}…`}
                aria-label={`Search ${meta.label}`}
                className="w-full rounded-lg border py-2 pl-9 pr-9 text-sm outline-none"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--ink-primary)",
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => updateParams({ q: null })}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              value={domain}
              onChange={(e) => updateParams({ domain: e.target.value, id: null })}
              aria-label="Filter by domain"
              className="rounded-lg border px-3 py-2 text-sm outline-none cursor-pointer"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--ink-primary)",
              }}
            >
              <option value="all">All domains</option>
              {domainCounts.map(([d, n]) => (
                <option key={d} value={d}>
                  {DOMAIN_SHORT_LABELS[d] || d} ({n})
                </option>
              ))}
            </select>

            {(filtersActive || focusId) && (
              <button
                type="button"
                onClick={() => {
                  const next = new URLSearchParams();
                  next.set("tab", tab);
                  setSearchParams(next, { replace: true });
                }}
                className="text-xs underline cursor-pointer"
                style={{ color: "var(--accent-brass)" }}
              >
                Reset filters
              </button>
            )}
          </div>

          {subCounts.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-code text-[10px] uppercase tracking-widest mr-1" style={{ color: "var(--ink-muted)" }}>
                {meta.subLabel}:
              </span>
              {[["all", all.length] as [string, number], ...subCounts].map(([key, count]) => {
                const isActive = sub === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateParams({ sub: key, id: null })}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors"
                    style={{
                      borderColor: isActive ? "var(--accent-brass)" : "var(--border-hairline)",
                      backgroundColor: isActive ? "var(--accent-brass-soft)" : "var(--bg-surface)",
                      color: isActive ? "var(--accent-brass)" : "var(--ink-secondary)",
                    }}
                  >
                    {key === "all" ? "All" : subLabel(key)}
                    <span className="font-mono-code text-[10px] opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
            Showing {Math.min(shown.length, filtered.length)} of {filtered.length} records
          </div>
        </div>

        {/* Cards */}
        {filtered.length === 0 ? (
          <div className="archive-card p-8 text-center text-sm" style={{ color: "var(--ink-secondary)" }}>
            No records match these filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {shown.map((rec) => (
              <RecordCard
                key={rec.id}
                rec={rec}
                tab={tab}
                expanded={expandedIds.has(rec.id)}
                focused={rec.id === focusId}
                onToggle={() => toggle(rec.id)}
              />
            ))}
          </div>
        )}

        {filtered.length > shown.length && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setLimit((l) => l + PAGE_SIZE)}
              className="rounded-lg border px-5 py-2 text-sm font-medium cursor-pointer hover:brightness-110"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--ink-primary)",
              }}
            >
              Show more ({filtered.length - shown.length} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
