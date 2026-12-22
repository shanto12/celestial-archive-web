import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Info,
  Orbit,
  Quote,
  Search,
  Split,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import { MarkdownContent } from "../essays/MarkdownContent";
import type { ExplorationTopic } from "../../types/data";

function topicNumber(n: number): string {
  return String(n).padStart(2, "0");
}

function topicHaystack(t: ExplorationTopic): string {
  return [
    t.question,
    t.short_title,
    t.category,
    t.why_it_emerged,
    t.corpus_consensus,
    t.who_said_what.map((v) => `${v.voice} ${v.take}`).join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

export function ExplorationsPage() {
  const { explorations, loadExplorations, loadCatalog, loadEntities } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [externalOpen, setExternalOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const dossierRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void loadExplorations();
    void loadCatalog();
    void loadEntities();
  }, [loadExplorations, loadCatalog, loadEntities]);

  const topics = explorations?.topics ?? [];
  const categories = explorations?.categories ?? [];
  const category = searchParams.get("cat") || "all";
  const query = searchParams.get("q") || "";
  const requestedSlug = searchParams.get("topic");

  const updateParams = (patch: Record<string, string | null>, replace = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "" || v === "all") next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { replace });
  };

  const categoryCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of topics) m.set(t.category, (m.get(t.category) || 0) + 1);
    return m;
  }, [topics]);

  const haystacks = useMemo(() => new Map(topics.map((t) => [t.id, topicHaystack(t)])), [topics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    return topics.filter((t) => {
      if (category !== "all" && t.category !== category) return false;
      if (terms.length === 0) return true;
      const hay = haystacks.get(t.id) || "";
      return terms.every((term) => hay.includes(term) || `${t.number}` === term);
    });
  }, [topics, category, query, haystacks]);

  const active = useMemo(() => {
    if (topics.length === 0) return null;
    if (requestedSlug) {
      const m = topics.find((t) => t.slug === requestedSlug || t.id === requestedSlug);
      if (m) return m;
    }
    return filtered[0] ?? topics[0];
  }, [topics, filtered, requestedSlug]);

  useEffect(() => {
    setExternalOpen(false);
    setSourcesOpen(false);
  }, [active?.slug]);

  const selectTopic = (slug: string) => {
    updateParams({ topic: slug });
    if (window.innerWidth < 1024) {
      dossierRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (!explorations || !active) {
    return <LoadingState label="Opening the Emergent Topic dossiers…" />;
  }

  const activeIdx = topics.findIndex((t) => t.id === active.id);
  const prev = activeIdx > 0 ? topics[activeIdx - 1] : null;
  const next = activeIdx < topics.length - 1 ? topics[activeIdx + 1] : null;
  const graphUrl = `/graph?entities=${encodeURIComponent(
    active.linked_entity_ids.join(",")
  )}&mode=entities`;

  return (
    <div className="animate-fade-rise">
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="border-b observatory-hero-bg" style={{ borderColor: "var(--border-hairline)" }}>
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-10 pb-8 space-y-4">
          <div
            className="inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 font-mono-code text-[11px] uppercase tracking-[0.14em]"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--accent-celestial-soft)",
              color: "var(--accent-celestial)",
            }}
          >
            <Orbit className="h-3.5 w-3.5" />
            <span>{explorations.stats.topic_count} Self-Discovered Emergent Topics</span>
            <span className="opacity-50">·</span>
            <span>{explorations.stats.category_count} Categories</span>
            <span className="opacity-50">·</span>
            <span>{explorations.stats.voice_count} Attributed Voices</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.06]">
            Emergent Topics the Corpus Kept Asking
          </h1>
          <p className="text-sm sm:text-base leading-relaxed max-w-4xl" style={{ color: "var(--ink-secondary)" }}>
            Beyond the nine core questions, these {explorations.stats.topic_count} questions surfaced recursively
            while cross-reading channeled, remote-viewing, ancient, esoteric, contact and consciousness sources.
            Each dossier states what the corpus says, who said it, where voices agree, where they collide, and
            what mainstream science or scholarship says — attribution over assertion.
          </p>
        </div>
      </section>

      {/* ── FILTER BAR ───────────────────────────────────────────────────── */}
      <div
        className="border-b"
        style={{ borderColor: "var(--border-hairline)", backgroundColor: "var(--bg-surface-subtle)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-3 space-y-3">
          <div className="relative max-w-xl">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => updateParams({ q: e.target.value })}
              placeholder="Search topics, voices, claims… (e.g. veil, hollow moon, mantis)"
              aria-label="Search emergent topics"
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
          <div className="flex flex-wrap gap-1.5">
            {[{ key: "all", label: "All Topics", count: topics.length }, ...categories.map((c) => ({
              key: c,
              label: c,
              count: categoryCounts.get(c) || 0,
            }))].map((pill) => {
              const isActive = category === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => updateParams({ cat: pill.key })}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    borderColor: isActive ? "var(--accent-celestial)" : "var(--border-hairline)",
                    backgroundColor: isActive ? "var(--accent-celestial-soft)" : "var(--bg-surface)",
                    color: isActive ? "var(--accent-celestial)" : "var(--ink-secondary)",
                  }}
                >
                  {pill.label}
                  <span className="font-mono-code text-[10px] opacity-70">{pill.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── SPLIT PANE ───────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Master list */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="lg:sticky lg:top-[76px]">
            <div className="mb-2 font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
              {filtered.length} of {topics.length} topics
            </div>
            <ul className="space-y-2 lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto lg:pr-1 max-h-[420px] overflow-y-auto">
              {filtered.length === 0 && (
                <li className="archive-card p-4 text-sm" style={{ color: "var(--ink-secondary)" }}>
                  No topics match this filter.{" "}
                  <button
                    type="button"
                    className="underline cursor-pointer"
                    style={{ color: "var(--accent-brass)" }}
                    onClick={() => updateParams({ q: null, cat: null })}
                  >
                    Reset filters
                  </button>
                </li>
              )}
              {filtered.map((t) => {
                const isActive = t.id === active.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => selectTopic(t.slug)}
                      className="archive-card archive-card-interactive w-full p-3.5 text-left cursor-pointer flex gap-3"
                      style={{
                        borderColor: isActive ? "var(--accent-celestial)" : undefined,
                        backgroundColor: isActive ? "var(--accent-celestial-soft)" : undefined,
                      }}
                      aria-current={isActive ? "true" : undefined}
                    >
                      <span
                        className="font-mono-code text-lg font-semibold leading-none pt-0.5"
                        style={{ color: "var(--accent-celestial)" }}
                      >
                        {topicNumber(t.number)}
                      </span>
                      <span className="min-w-0 space-y-1">
                        <span className="block font-display text-[15px] font-semibold leading-snug">
                          {t.short_title}
                        </span>
                        <span
                          className="block font-mono-code text-[10px] uppercase tracking-wider"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {t.category} · {t.voice_count} voices
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Dossier reader */}
        <div ref={dossierRef} className="lg:col-span-8 xl:col-span-9 space-y-6 scroll-mt-24 min-w-0">
          {/* Header */}
          <section className="archive-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-mono-code text-xs font-semibold uppercase tracking-widest"
                  style={{ color: "var(--accent-celestial)" }}
                >
                  Topic {topicNumber(active.number)} of {topics.length}
                </span>
                <span
                  className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-surface-subtle)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {active.category}
                </span>
              </div>
              {active.linked_entity_ids.length > 0 && (
                <Link
                  to={graphUrl}
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all hover:brightness-110"
                  style={{ backgroundColor: "var(--accent-brass)", color: "#0B0D12" }}
                >
                  <GitBranch className="h-4 w-4" />
                  Explore Entity Network in Graph ({active.linked_entity_ids.length})
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
              {active.question}
            </h2>

            <div
              className="rounded-xl border-l-4 p-4 sm:p-5"
              style={{
                borderLeftColor: "var(--accent-celestial)",
                backgroundColor: "var(--bg-surface-subtle)",
                borderTop: "1px solid var(--border-hairline)",
                borderRight: "1px solid var(--border-hairline)",
                borderBottom: "1px solid var(--border-hairline)",
              }}
            >
              <div
                className="font-mono-code text-[10px] uppercase tracking-[0.16em] mb-1.5"
                style={{ color: "var(--accent-celestial)" }}
              >
                Why This Topic Emerged Recursively
              </div>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink-primary)" }}>
                {active.why_it_emerged}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="font-mono-code text-[10px] uppercase tracking-widest mr-1"
                style={{ color: "var(--ink-muted)" }}
              >
                Linked Domains ({active.linked_domains.length}):
              </span>
              {active.linked_domains.map((d) => (
                <Link key={d} to={`/catalog?domain=${encodeURIComponent(d)}`}>
                  <DomainPill domainId={d} className="hover:brightness-110 transition-all" />
                </Link>
              ))}
            </div>
          </section>

          {/* Corpus consensus */}
          <section className="archive-card p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: "var(--border-hairline)" }}>
              <BookOpen className="h-4 w-4" style={{ color: "var(--accent-brass)" }} />
              <h3 className="font-display text-xl sm:text-2xl font-semibold">Corpus Consensus</h3>
            </div>
            <MarkdownContent markdown={active.corpus_consensus} className="max-w-4xl" />
          </section>

          {/* Who said what */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Quote className="h-4 w-4" style={{ color: "var(--accent-brass)" }} />
              <h3 className="font-display text-xl sm:text-2xl font-semibold">
                Who Said What{" "}
                <span className="font-mono-code text-sm font-normal" style={{ color: "var(--ink-muted)" }}>
                  ({active.who_said_what.length} voices)
                </span>
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {active.who_said_what.map((v, idx) => (
                <article key={`${v.source_id}-${idx}`} className="archive-card p-4 space-y-2.5 flex flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h4 className="font-display text-base font-semibold leading-snug max-w-[70%]">{v.voice}</h4>
                    <DomainPill domainId={v.domain_id} />
                  </div>
                  <p className="text-sm leading-relaxed flex-1" style={{ color: "var(--ink-secondary)" }}>
                    {v.take}
                  </p>
                  <div>
                    <CitationChip sourceId={v.source_id} showId />
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Agreements vs contradictions */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div
              className="archive-card p-6 space-y-4"
              style={{ borderColor: "color-mix(in srgb, var(--accent-celadon) 34%, var(--border-hairline))" }}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" style={{ color: "var(--accent-celadon)" }} />
                <h3 className="font-display text-xl font-semibold" style={{ color: "var(--accent-celadon)" }}>
                  Key Agreements
                </h3>
              </div>
              <ul className="space-y-2.5">
                {active.key_agreements.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-lg border p-3 text-sm leading-relaxed"
                    style={{
                      borderColor: "color-mix(in srgb, var(--accent-celadon) 22%, transparent)",
                      backgroundColor: "var(--accent-celadon-soft)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    <span
                      className="font-mono-code text-[11px] font-semibold mt-0.5 shrink-0"
                      style={{ color: "var(--accent-celadon)" }}
                    >
                      {topicNumber(idx + 1)}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="archive-card p-6 space-y-4"
              style={{ borderColor: "color-mix(in srgb, var(--accent-terracotta) 34%, var(--border-hairline))" }}
            >
              <div className="flex items-center gap-2">
                <Split className="h-5 w-5" style={{ color: "var(--accent-terracotta)" }} />
                <h3 className="font-display text-xl font-semibold" style={{ color: "var(--accent-terracotta)" }}>
                  Key Contradictions
                </h3>
              </div>
              <ul className="space-y-2.5">
                {active.key_contradictions.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-lg border p-3 text-sm leading-relaxed"
                    style={{
                      borderColor: "color-mix(in srgb, var(--accent-terracotta) 22%, transparent)",
                      backgroundColor: "var(--accent-terracotta-soft)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    <span
                      className="font-mono-code text-[11px] font-semibold mt-0.5 shrink-0"
                      style={{ color: "var(--accent-terracotta)" }}
                    >
                      {topicNumber(idx + 1)}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* External context */}
          <section className="archive-card overflow-hidden">
            <button
              type="button"
              onClick={() => setExternalOpen((o) => !o)}
              aria-expanded={externalOpen}
              className="flex w-full items-center justify-between gap-3 p-5 text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Info className="h-4 w-4" style={{ color: "var(--accent-celestial)" }} />
                <span className="font-display text-lg font-semibold">External Context &amp; Mainstream Baseline</span>
              </span>
              {externalOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {externalOpen && (
              <div className="border-t px-5 pb-5 pt-4" style={{ borderColor: "var(--border-hairline)" }}>
                <MarkdownContent markdown={active.external_context} className="max-w-4xl" />
              </div>
            )}
          </section>

          {/* Linked entities + sources */}
          <section className="archive-card p-6 space-y-5">
            {active.linked_entity_ids.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold">
                    Linked Entities ({active.linked_entity_ids.length})
                  </h3>
                  <Link
                    to={graphUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:brightness-110"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    <GitBranch className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
                    Explore Entity Network in Graph
                  </Link>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {active.linked_entity_ids.map((eid) => (
                    <EntityChip key={eid} entityId={eid} />
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setSourcesOpen((o) => !o)}
                aria-expanded={sourcesOpen}
                className="inline-flex items-center gap-2 font-display text-lg font-semibold cursor-pointer"
              >
                Cited Sources ({active.cited_source_ids.length})
                {sourcesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {sourcesOpen && (
                <div className="flex flex-wrap gap-1.5">
                  {active.cited_source_ids.map((sid) => (
                    <CitationChip key={sid} sourceId={sid} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Prev / Next */}
          <nav className="flex items-stretch justify-between gap-3" aria-label="Topic navigation">
            {prev ? (
              <button
                type="button"
                onClick={() => selectTopic(prev.slug)}
                className="archive-card archive-card-interactive flex-1 p-4 text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
                  <ArrowLeft className="h-3 w-3" /> Previous · {topicNumber(prev.number)}
                </div>
                <div className="mt-1 font-display text-base font-semibold">{prev.short_title}</div>
              </button>
            ) : (
              <div className="flex-1" />
            )}
            {next ? (
              <button
                type="button"
                onClick={() => selectTopic(next.slug)}
                className="archive-card archive-card-interactive flex-1 p-4 text-right cursor-pointer"
              >
                <div className="flex items-center justify-end gap-1.5 font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
                  Next · {topicNumber(next.number)} <ArrowRight className="h-3 w-3" />
                </div>
                <div className="mt-1 font-display text-base font-semibold">{next.short_title}</div>
              </button>
            ) : (
              <div className="flex-1" />
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}
