import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookMarked,
  BookOpen,
  Compass,
  FileText,
  Scale,
  Orbit,
  Search,
  Sparkles,
  Telescope,
  Users,
  X,
} from "lucide-react";
import { useData } from "../context/DataContext";
import { DOMAIN_SHORT_LABELS, type BeingsData, type ExplorationsData } from "../types/data";

type SearchCategory =
  | "all"
  | "synthesis"
  | "topics"
  | "beings"
  | "future"
  | "sources"
  | "entities"
  | "claims"
  | "essays"
  | "books";

interface SearchHit {
  id: string;
  category: Exclude<SearchCategory, "all">;
  title: string;
  subtitle: string;
  meta: string;
  onSelect: () => void;
}

/* ── Token-based matching for the Explorations + Beings indexes ───────── */

function tokenizeQuery(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[“”"']/g, "")
    .split(/\s+/)
    .filter(Boolean);
}

function escapeRe(t: string): string {
  return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Short / numeric tokens must match on word boundaries ("13" must not hit "2013"). */
function compileTokens(tokens: string[]): RegExp[] {
  return tokens.map((t) =>
    t.length <= 2 || /^\d+$/.test(t)
      ? new RegExp(`(^|[^a-z0-9])${escapeRe(t)}($|[^a-z0-9])`)
      : new RegExp(escapeRe(t))
  );
}

interface IndexedRecord {
  id: string;
  title: string;
  titleLower: string;
  subtitle: string;
  meta: string;
  hay: string;
  url: string;
}

function joinHay(parts: (string | string[] | null | undefined)[]): string {
  return parts
    .flatMap((p) => (Array.isArray(p) ? p : [p]))
    .filter((p): p is string => typeof p === "string")
    .join(" \n ")
    .toLowerCase();
}

function prettify(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildTopicIndex(data: ExplorationsData): IndexedRecord[] {
  return data.topics.map((t) => ({
    id: t.id,
    title: `${String(t.number).padStart(2, "0")} · ${t.short_title}`,
    titleLower: `${t.short_title} ${t.question} ${t.slug.replace(/-/g, " ")}`.toLowerCase(),
    subtitle: t.question,
    meta: `Topic ${String(t.number).padStart(2, "0")} · ${t.voice_count} voices`,
    hay: joinHay([
      t.short_title,
      t.question,
      t.slug.replace(/-/g, " "),
      t.category,
      t.why_it_emerged,
      t.corpus_consensus,
      t.key_agreements,
      t.key_contradictions,
      t.who_said_what.map((v) => `${v.voice} ${v.take}`),
    ]),
    url: `/explorations?topic=${encodeURIComponent(t.slug)}`,
  }));
}

function buildBeingsIndex(data: BeingsData): IndexedRecord[] {
  const out: IndexedRecord[] = [];
  const add = (
    tab: string,
    tabLabel: string,
    id: string,
    title: string,
    aliases: string[],
    subtitle: string,
    sub: string,
    texts: (string | string[] | null | undefined)[]
  ) =>
    out.push({
      id,
      title,
      titleLower: joinHay([title, aliases]),
      subtitle,
      meta: `${tabLabel} · ${prettify(sub)}`,
      hay: joinHay([title, aliases, ...texts]),
      url: `/beings?tab=${tab}&id=${encodeURIComponent(id)}`,
    });
  for (const r of data.channeled_beings)
    add("channeled", "Channeled Being", r.id, r.name, r.aliases ?? [], r.core_teachings, r.category, [
      r.claimed_origin_or_density, r.channelers_or_mediums, r.key_works, r.core_teachings, r.alleged_alignment, r.caveats,
    ]);
  for (const r of data.ascended_masters_angels)
    add("masters", "Master / Angel", r.id, r.name, r.aliases ?? [], r.role_and_domain, r.category, [
      r.tradition_or_origin, r.associated_channels_or_texts, r.role_and_domain, r.alleged_alignment, r.caveats,
    ]);
  for (const r of data.nhi_species_civilizations)
    add("nhi", "NHI / Civilization", r.id, r.name, r.aliases ?? [], r.reported_appearance_and_traits, r.category, [
      r.claimed_origin, r.reported_appearance_and_traits, r.alleged_intent_and_debates, r.key_witnesses_or_sources,
    ]);
  for (const r of data.people)
    add("people", "Person", r.id, r.name, [], r.bio_summary, r.role, [
      r.lifespan_or_active, r.associated_beings_or_topics, r.key_works, r.bio_summary,
    ]);
  for (const r of data.landmark_sessions)
    add("sessions", "Session", r.id, r.title, [], r.key_revelations_or_claims, r.session_type, [
      r.date, r.participants, r.key_revelations_or_claims,
    ]);
  return out;
}

function searchIndex(index: IndexedRecord[], q: string, limit: number): IndexedRecord[] {
  const tokens = tokenizeQuery(q);
  if (tokens.length === 0) return index.slice(0, limit);
  const res = compileTokens(tokens);
  const scored: { r: IndexedRecord; score: number }[] = [];
  for (const r of index) {
    if (!res.every((re) => re.test(r.hay))) continue;
    let score = 0;
    for (const re of res) if (re.test(r.titleLower)) score += 3;
    if (r.titleLower.includes(q.trim().toLowerCase())) score += 5;
    scored.push({ r, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.r);
}

export function CommandSearch() {
  const {
    summary,
    searchOpen,
    closeSearch,
    catalog,
    entities,
    claims,
    essays,
    books,
    synthesis,
    futureScenarios,
    explorations,
    beings,
    loadExplorations,
    loadBeings,
    loadCatalog,
    loadEntities,
    loadClaims,
    loadEssays,
    loadBooks,
    loadSynthesis,
    loadFutureScenarios,
    openSource,
    openEntity,
  } = useData();

  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SearchCategory>("all");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Lazy-load searchable datasets once modal opens
  useEffect(() => {
    if (!searchOpen) return;
    void Promise.all([
      loadCatalog(),
      loadEntities(),
      loadClaims(),
      loadEssays(),
      loadBooks(),
      loadSynthesis(),
      loadFutureScenarios(),
      loadExplorations(),
      loadBeings(),
    ]);
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [
    searchOpen,
    loadCatalog,
    loadEntities,
    loadClaims,
    loadEssays,
    loadBooks,
    loadSynthesis,
    loadFutureScenarios,
    loadExplorations,
    loadBeings,
  ]);

  const topicIndex = useMemo(() => (explorations ? buildTopicIndex(explorations) : []), [explorations]);
  const beingsIndex = useMemo(() => (beings ? buildBeingsIndex(beings) : []), [beings]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, category]);

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const hits: SearchHit[] = [];

    const want = (c: Exclude<SearchCategory, "all">) =>
      category === "all" || category === c;

    // Grand Synthesis Answers (10)
    if (want("synthesis") && synthesis) {
      let count = 0;
      const limit = category === "synthesis" ? 20 : 4;
      for (const ans of synthesis.answers) {
        if (count >= limit) break;
        const match =
          !q ||
          ans.question.toLowerCase().includes(q) ||
          ans.short_label.toLowerCase().includes(q) ||
          ans.corpus_consensus_headline.toLowerCase().includes(q) ||
          ans.slug.toLowerCase().includes(q) ||
          ans.key_agreements.some((k) => k.toLowerCase().includes(q));
        if (match) {
          count++;
          hits.push({
            id: `synthesis-${ans.slug}`,
            category: "synthesis",
            title: ans.question,
            subtitle: ans.corpus_consensus_headline,
            meta: `Q${ans.order} · ${ans.alignment_domains.length} domains`,
            onSelect: () => {
              closeSearch();
              navigate(`/synthesis?q=${encodeURIComponent(ans.slug)}`);
            },
          });
        }
      }
    }

    // Emergent Exploratory Topics (32) → /explorations
    if (want("topics") && explorations) {
      const limit = category === "topics" ? 32 : 4;
      for (const rec of searchIndex(topicIndex, query, limit)) {
        hits.push({
          id: `topic-${rec.id}`,
          category: "topics",
          title: rec.title,
          subtitle: rec.subtitle,
          meta: rec.meta,
          onSelect: () => {
            closeSearch();
            navigate(rec.url);
          },
        });
      }
    }

    // Beings, Masters, NHI, People & Sessions (340) → /beings
    if (want("beings") && beings) {
      const limit = category === "beings" ? 40 : 8;
      for (const rec of searchIndex(beingsIndex, query, limit)) {
        hits.push({
          id: `being-${rec.id}`,
          category: "beings",
          title: rec.title,
          subtitle: rec.subtitle,
          meta: rec.meta,
          onSelect: () => {
            closeSearch();
            navigate(rec.url);
          },
        });
      }
    }

    // Future Scenarios (8)
    if (want("future") && futureScenarios) {
      let count = 0;
      const limit = category === "future" ? 20 : 4;
      for (const sc of futureScenarios.scenarios) {
        if (count >= limit) break;
        const match =
          !q ||
          sc.question.toLowerCase().includes(q) ||
          sc.category.toLowerCase().includes(q) ||
          sc.best_estimate.toLowerCase().includes(q) ||
          sc.esoteric_or_fringe_framing.toLowerCase().includes(q) ||
          sc.slug.toLowerCase().includes(q);
        if (match) {
          count++;
          hits.push({
            id: `future-${sc.id}`,
            category: "future",
            title: sc.question,
            subtitle: sc.best_estimate,
            meta: `${sc.plausibility_rating} · ${sc.time_horizon}`,
            onSelect: () => {
              closeSearch();
              navigate("/future");
            },
          });
        }
      }
    }

    // Essays
    if (want("essays") && essays) {
      for (const es of essays.essays) {
        if (
          !q ||
          es.title.toLowerCase().includes(q) ||
          es.subtitle.toLowerCase().includes(q) ||
          es.slug.toLowerCase().includes(q)
        ) {
          hits.push({
            id: `essay-${es.slug}`,
            category: "essays",
            title: es.title,
            subtitle: es.subtitle,
            meta: `Essay #${es.order} · ${es.reading_time_minutes}m`,
            onSelect: () => {
              closeSearch();
              navigate(`/questions/${es.slug}`);
            },
          });
        }
      }
    }

    // Books (5)
    if (want("books") && books) {
      for (const bk of books.books) {
        if (
          !q ||
          bk.title.toLowerCase().includes(q) ||
          bk.subtitle.toLowerCase().includes(q)
        ) {
          hits.push({
            id: `book-${bk.id}`,
            category: "books",
            title: bk.title,
            subtitle: bk.subtitle,
            meta: `Book ${bk.order} · ${bk.chapters.length} chapters`,
            onSelect: () => {
              closeSearch();
              navigate(`/books?book=${bk.slug}`);
            },
          });
        }
      }
    }

    // Entities (317)
    if (want("entities") && entities) {
      let count = 0;
      const limit = category === "entities" ? 30 : 8;
      for (const ent of entities.entities) {
        if (count >= limit) break;
        const match =
          !q ||
          ent.name.toLowerCase().includes(q) ||
          ent.id.toLowerCase().includes(q) ||
          ent.aliases.some((a) => a.toLowerCase().includes(q)) ||
          ent.brief_description.toLowerCase().includes(q);
        if (match) {
          count++;
          hits.push({
            id: `ent-${ent.id}`,
            category: "entities",
            title: ent.name,
            subtitle: ent.brief_description || ent.entity_type.replace(/_/g, " "),
            meta: `${ent.domains.length} domains · ${ent.linked_source_ids.length} src`,
            onSelect: () => {
              closeSearch();
              openEntity(ent.id);
            },
          });
        }
      }
    }

    // Sources (839)
    if (want("sources") && catalog) {
      let count = 0;
      const limit = category === "sources" ? 35 : 10;
      for (const src of catalog.sources) {
        if (count >= limit) break;
        const match =
          !q ||
          src.title.toLowerCase().includes(q) ||
          src.id.toLowerCase().includes(q) ||
          src.authors_or_channels.some((a) => a.toLowerCase().includes(q)) ||
          src.summary.toLowerCase().includes(q) ||
          src.key_concepts.some((k) => k.toLowerCase().includes(q));
        if (match) {
          count++;
          hits.push({
            id: `src-${src.id}`,
            category: "sources",
            title: src.title,
            subtitle:
              src.authors_or_channels.length > 0
                ? `${src.authors_or_channels.join(", ")} — ${src.summary}`
                : src.summary,
            meta: `Tier ${src.priority_tier} · ${DOMAIN_SHORT_LABELS[src.domain_id]}`,
            onSelect: () => {
              closeSearch();
              openSource(src.id);
            },
          });
        }
      }
    }

    // Claims (410)
    if (want("claims") && claims) {
      let count = 0;
      const limit = category === "claims" ? 30 : 8;
      for (const clm of claims.claims) {
        if (count >= limit) break;
        const match =
          !q ||
          clm.claim_title.toLowerCase().includes(q) ||
          clm.claim_text.toLowerCase().includes(q) ||
          clm.id.toLowerCase().includes(q);
        if (match) {
          count++;
          hits.push({
            id: `clm-${clm.id}`,
            category: "claims",
            title: clm.claim_title,
            subtitle: clm.claim_text,
            meta: `${clm.id} · ${DOMAIN_SHORT_LABELS[clm.domain_id]}`,
            onSelect: () => {
              closeSearch();
              if (clm.cluster_id) {
                navigate(`/convergence?cluster=${encodeURIComponent(clm.cluster_id)}`);
              } else {
                navigate(`/graph?node=${encodeURIComponent(clm.id)}`);
              }
            },
          });
        }
      }
    }

    return hits;
  }, [
    query,
    category,
    catalog,
    entities,
    claims,
    essays,
    books,
    synthesis,
    futureScenarios,
    explorations,
    beings,
    topicIndex,
    beingsIndex,
    closeSearch,
    navigate,
    openSource,
    openEntity,
  ]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeSearch();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && results[selectedIdx]) {
        e.preventDefault();
        results[selectedIdx].onSelect();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, closeSearch, results, selectedIdx]);

  if (!searchOpen) return null;

  const isLoading =
    !catalog ||
    !entities ||
    !claims ||
    !essays ||
    !books ||
    !synthesis ||
    !futureScenarios ||
    !explorations ||
    !beings;

  const synthesisCount =
    summary?.counts.synthesis_answers ?? synthesis?.answers.length ?? 10;
  const futureCount =
    summary?.counts.future_scenarios ?? futureScenarios?.scenarios.length ?? 8;
  const topicsCount =
    summary?.counts.exploratory_topics ?? explorations?.topics.length ?? 32;
  const beingsCount =
    summary?.counts.beings_directory_total ?? 340;
  const sourcesCount = summary?.counts.sources ?? 2151;
  const entitiesCount = summary?.counts.entities ?? 747;
  const claimsCount = summary?.counts.claims ?? 834;
  const essaysCount = summary?.counts.essays ?? essays?.essays.length ?? 12;
  const booksCount = summary?.counts.books ?? books?.books.length ?? 5;
  const totalIndexed =
    sourcesCount +
    entitiesCount +
    claimsCount +
    essaysCount +
    booksCount +
    synthesisCount +
    futureCount +
    topicsCount +
    beingsCount;

  const categoryIcon = (cat: Exclude<SearchCategory, "all">) => {
    switch (cat) {
      case "synthesis":
        return <Compass className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />;
      case "topics":
        return <Orbit className="h-3.5 w-3.5" style={{ color: "var(--accent-celestial)" }} />;
      case "beings":
        return <Users className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />;
      case "future":
        return <Telescope className="h-3.5 w-3.5" style={{ color: "var(--accent-celestial)" }} />;
      case "sources":
        return <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />;
      case "entities":
        return <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent-celestial)" }} />;
      case "claims":
        return <Scale className="h-3.5 w-3.5" style={{ color: "var(--accent-celadon)" }} />;
      case "essays":
        return <FileText className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />;
      case "books":
        return <BookMarked className="h-3.5 w-3.5" style={{ color: "var(--accent-terracotta)" }} />;
    }
  };

  const categoryBadge = (cat: Exclude<SearchCategory, "all">) => {
    switch (cat) {
      case "synthesis":
        return {
          label: "Synthesis",
          color: "var(--accent-brass)",
          bg: "var(--accent-brass-soft)",
        };
      case "topics":
        return {
          label: "Topic",
          color: "var(--accent-celestial)",
          bg: "rgba(126, 147, 201, 0.14)",
        };
      case "beings":
        return {
          label: "Being",
          color: "var(--accent-brass)",
          bg: "var(--accent-brass-soft)",
        };
      case "future":
        return {
          label: "Future",
          color: "var(--accent-celestial)",
          bg: "rgba(126, 147, 201, 0.14)",
        };
      case "sources":
        return {
          label: "Source",
          color: "var(--accent-brass)",
          bg: "transparent",
        };
      case "entities":
        return {
          label: "Entity",
          color: "var(--accent-celestial)",
          bg: "transparent",
        };
      case "claims":
        return {
          label: "Claim",
          color: "var(--accent-celadon)",
          bg: "transparent",
        };
      case "essays":
        return {
          label: "Essay",
          color: "var(--accent-brass)",
          bg: "transparent",
        };
      case "books":
        return {
          label: "Book",
          color: "var(--accent-terracotta)",
          bg: "transparent",
        };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Archive Search"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={closeSearch}
      />

      <div
        className="relative z-10 w-full max-w-2xl rounded-xl border overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.55)",
        }}
      >
        {/* Search Input */}
        <div
          className="flex items-center gap-3 border-b px-4 py-3.5"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: "var(--accent-brass)" }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${sourcesCount.toLocaleString()} sources, ${entitiesCount} entities, ${claimsCount} claims, ${synthesisCount} synthesis answers, ${topicsCount} emergent topics, ${beingsCount} beings & sessions, ${futureCount} future scenarios, ${essaysCount} essays, ${booksCount} books…`}
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: "var(--ink-primary)" }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 cursor-pointer"
              style={{ color: "var(--ink-muted)" }}
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd
            className="hidden sm:inline-block rounded border px-1.5 py-0.5 font-mono-code text-[10px]"
            style={{
              borderColor: "var(--border-hairline)",
              color: "var(--ink-muted)",
            }}
          >
            ESC
          </kbd>
        </div>

        {/* Category Filter Bar */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto border-b px-4 py-2"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface-subtle)",
          }}
        >
          {(
            [
              ["all", "All"],
              ["synthesis", `Synthesis (${synthesisCount})`],
              ["topics", `Topics (${topicsCount})`],
              ["beings", `Beings (${beingsCount})`],
              ["future", `Future (${futureCount})`],
              ["sources", `Sources (${sourcesCount.toLocaleString()})`],
              ["entities", `Entities (${entitiesCount})`],
              ["claims", `Claims (${claimsCount})`],
              ["essays", `Essays (${essaysCount})`],
              ["books", `Books (${booksCount})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className="rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  category === id ? "var(--accent-brass-soft)" : "transparent",
                color:
                  category === id ? "var(--accent-brass)" : "var(--ink-muted)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {isLoading ? (
            <div className="py-10 text-center font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
              Indexing archive bundles…
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
                No matching records for &ldquo;{query}&rdquo;
              </p>
              <p className="font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
                Try &ldquo;Sanat Kumara&rdquo;, &ldquo;Ra Session 13&rdquo;, &ldquo;Veil of Forgetting&rdquo;, &ldquo;Hollow Moon&rdquo;, or &ldquo;Carla Rueckert&rdquo;
              </p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {results.map((hit, idx) => {
                const active = idx === selectedIdx;
                const badge = categoryBadge(hit.category);
                return (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={hit.onSelect}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? "var(--bg-surface-elevated)"
                          : "transparent",
                      }}
                    >
                      <span className="mt-0.5 shrink-0">{categoryIcon(hit.category)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="rounded border px-1.5 py-0.5 font-mono-code text-[9px] uppercase tracking-wider shrink-0"
                              style={{
                                borderColor: "var(--border-hairline)",
                                backgroundColor: badge.bg,
                                color: badge.color,
                              }}
                            >
                              {badge.label}
                            </span>
                            <span
                              className="text-sm font-medium truncate"
                              style={{ color: "var(--ink-primary)" }}
                            >
                              {hit.title}
                            </span>
                          </div>
                          <span
                            className="font-mono-code text-[10px] shrink-0"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {hit.meta}
                          </span>
                        </div>
                        <p
                          className="text-xs truncate mt-0.5"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {hit.subtitle}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Hints */}
        <div
          className="flex items-center justify-between border-t px-4 py-2 font-mono-code text-[10px]"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface-subtle)",
            color: "var(--ink-muted)",
          }}
        >
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span>{totalIndexed.toLocaleString()} indexed archive records</span>
        </div>
      </div>
    </div>
  );
}
