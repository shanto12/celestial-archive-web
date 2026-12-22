import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GitCompareArrows,
  Layers,
  List,
  Scale,
  Sparkles,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { ConvergenceBadge } from "../../components/ConvergenceBadge";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import { CORE_QUESTION_LABELS } from "../../types/data";
import { MarkdownContent, renderInlineMarkdown } from "./MarkdownContent";
import { toRomanNumeral } from "./essayUtils";

interface TocItem {
  id: string;
  label: string;
  group: "section" | "analysis";
}

export function EssayReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const { essays, loadEssays, loadCatalog, loadEntities } = useData();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");
  const [showAllSources, setShowAllSources] = useState(false);

  useEffect(() => {
    void loadEssays();
    void loadCatalog();
    void loadEntities();
  }, [loadEssays, loadCatalog, loadEntities]);

  // Reset local state & scroll to top on slug change
  useEffect(() => {
    setShowAllSources(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [slug]);

  const sortedEssays = useMemo(() => {
    if (!essays) return [];
    return [...essays.essays].sort((a, b) => a.order - b.order);
  }, [essays]);

  const essay = useMemo(
    () => sortedEssays.find((e) => e.slug === slug),
    [sortedEssays, slug]
  );

  const tocItems: TocItem[] = useMemo(() => {
    if (!essay) return [];
    const items: TocItem[] = essay.sections.map((s) => ({
      id: `sec-${s.id}`,
      label: s.heading,
      group: "section",
    }));
    if (essay.traditions_compared.length > 0) {
      items.push({
        id: "traditions-compared",
        label: "Traditions Compared",
        group: "analysis",
      });
    }
    if (essay.convergences.length > 0) {
      items.push({
        id: "where-sources-converge",
        label: "Where Sources Converge",
        group: "analysis",
      });
    }
    if (essay.contradictions.length > 0) {
      items.push({
        id: "where-sources-contradict",
        label: "Where Sources Contradict",
        group: "analysis",
      });
    }
    items.push({
      id: "bibliography-entities",
      label: "Sources & Entities",
      group: "analysis",
    });
    return items;
  }, [essay]);

  // Reading progress hairline bar
  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
      } else {
        setScrollProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
      }
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [slug, essay]);

  // Track active TOC section via IntersectionObserver
  useEffect(() => {
    if (!tocItems.length) return;
    setActiveId(tocItems[0].id);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: [0, 0.25, 0.5] }
    );

    for (const item of tocItems) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [tocItems]);

  const { prevEssay, nextEssay, relatedEssays } = useMemo(() => {
    if (!essay) {
      return { prevEssay: undefined, nextEssay: undefined, relatedEssays: [] };
    }
    const idx = sortedEssays.findIndex((e) => e.slug === essay.slug);
    const prev = idx > 0 ? sortedEssays[idx - 1] : undefined;
    const next = idx >= 0 && idx < sortedEssays.length - 1 ? sortedEssays[idx + 1] : undefined;
    const related = essay.related_essay_slugs
      .map((rs) => sortedEssays.find((e) => e.slug === rs))
      .filter((e): e is NonNullable<typeof e> => Boolean(e) && e?.slug !== essay.slug);
    return { prevEssay: prev, nextEssay: next, relatedEssays: related };
  }, [essay, sortedEssays]);

  if (!essays) {
    return <LoadingState label="Loading comparative synthesis essay…" />;
  }

  if (!essay) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-24 text-center space-y-5">
        <div
          className="font-mono-code text-xs uppercase tracking-widest"
          style={{ color: "var(--accent-terracotta)" }}
        >
          Monograph Not Found
        </div>
        <h1 className="font-display text-4xl font-semibold">
          Essay “{slug}” could not be located
        </h1>
        <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
          Browse the complete anthology of 10 comparative essays instead.
        </p>
        <Link
          to="/questions"
          className="inline-flex items-center gap-2 rounded-full border px-5 py-2 font-mono-code text-xs uppercase tracking-wider"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--accent-brass-soft)",
            color: "var(--accent-brass)",
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Essays
        </Link>
      </div>
    );
  }

  const roman = toRomanNumeral(essay.order);
  const qLabel = CORE_QUESTION_LABELS[essay.core_question] || essay.core_question;
  const visibleSources = showAllSources
    ? essay.cited_source_ids
    : essay.cited_source_ids.slice(0, 24);

  const handleTocClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Top Edge Reading Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-[2px] pointer-events-none"
        style={{ backgroundColor: "transparent" }}
      >
        <div
          className="h-full transition-[width] duration-100 ease-out"
          style={{
            width: `${scrollProgress}%`,
            background:
              "linear-gradient(90deg, var(--accent-brass), var(--accent-celadon))",
          }}
        />
      </div>

      {/* Monograph Hero Header */}
      <header
        className="observatory-hero-bg border-b"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-10 sm:pb-12">
          <div className="max-w-4xl space-y-5 animate-fade-rise">
            <Link
              to="/questions"
              className="inline-flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-widest transition-colors hover:opacity-80"
              style={{ color: "var(--accent-brass)" }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Comparative Essays
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="font-mono-code text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: "var(--accent-brass)" }}
              >
                Monograph {roman}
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
              <ConvergenceBadge tier={essay.dominant_convergence_tier} />
            </div>

            <div className="space-y-2.5">
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08]"
                style={{ color: "var(--ink-primary)" }}
              >
                {essay.title}
              </h1>
              <p
                className="font-serif-editorial text-xl sm:text-2xl italic leading-snug"
                style={{ color: "var(--ink-secondary)" }}
              >
                {essay.subtitle}
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs tabular-nums pt-1"
              style={{ color: "var(--ink-muted)" }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
                {essay.reading_time_minutes} min read
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
                {essay.word_count.toLocaleString()} words
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
                {essay.cited_source_ids.length} sources cited
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent-celestial)" }} />
                {essay.related_entity_ids.length} linked entities
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Scholarly Reading Layout */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-10 xl:gap-14 items-start">
          {/* Sticky Left Table of Contents */}
          <aside className="hidden lg:block lg:sticky lg:top-24 space-y-5">
            <div className="space-y-3">
              <div
                className="flex items-center gap-2 font-mono-code text-[10px] uppercase tracking-[0.2em] font-semibold"
                style={{ color: "var(--ink-muted)" }}
              >
                <List className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
                Contents
              </div>

              <nav
                aria-label="Table of contents"
                className="space-y-1 border-l pl-3"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                {tocItems
                  .filter((item) => item.group === "section")
                  .map((item, idx) => {
                    const isActive = activeId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTocClick(item.id)}
                        className="relative block w-full text-left py-1.5 px-2 rounded-r text-[13px] leading-snug transition-colors cursor-pointer"
                        style={{
                          color: isActive
                            ? "var(--accent-brass)"
                            : "var(--ink-secondary)",
                          backgroundColor: isActive
                            ? "var(--accent-brass-soft)"
                            : "transparent",
                          fontWeight: isActive ? 600 : 400,
                        }}
                      >
                        {isActive && (
                          <span
                            className="absolute -left-[13px] top-1.5 bottom-1.5 w-[2px] rounded-full"
                            style={{ backgroundColor: "var(--accent-brass)" }}
                          />
                        )}
                        <span
                          className="font-mono-code text-[10px] mr-1.5 opacity-65"
                        >
                          {idx + 1}.
                        </span>
                        {item.label}
                      </button>
                    );
                  })}

                <div
                  className="my-2.5 h-px"
                  style={{ backgroundColor: "var(--border-subtle)" }}
                />

                {tocItems
                  .filter((item) => item.group === "analysis")
                  .map((item) => {
                    const isActive = activeId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTocClick(item.id)}
                        className="relative block w-full text-left py-1.5 px-2 rounded-r text-[12px] font-mono-code leading-snug transition-colors cursor-pointer"
                        style={{
                          color: isActive
                            ? "var(--accent-brass)"
                            : "var(--ink-muted)",
                          backgroundColor: isActive
                            ? "var(--accent-brass-soft)"
                            : "transparent",
                        }}
                      >
                        {isActive && (
                          <span
                            className="absolute -left-[13px] top-1.5 bottom-1.5 w-[2px] rounded-full"
                            style={{ backgroundColor: "var(--accent-brass)" }}
                          />
                        )}
                        {item.label}
                      </button>
                    );
                  })}
              </nav>
            </div>

            {/* Compact Progress Readout */}
            <div className="archive-card p-3.5 space-y-2">
              <div
                className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                <span>Reading Progress</span>
                <span className="tabular-nums" style={{ color: "var(--accent-brass)" }}>
                  {Math.round(scrollProgress)}%
                </span>
              </div>
              <div
                className="h-1 rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--bg-surface-elevated)" }}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-150"
                  style={{
                    width: `${scrollProgress}%`,
                    background:
                      "linear-gradient(90deg, var(--accent-brass), var(--accent-celadon))",
                  }}
                />
              </div>
            </div>
          </aside>

          {/* Main Reading Column */}
          <article className="min-w-0 space-y-12">
            {/* Executive Synthesis Lead Box */}
            <section
              className="archive-card p-6 sm:p-8 border-l-[3px] max-w-3xl"
              style={{ borderLeftColor: "var(--accent-brass)" }}
            >
              <div
                className="font-mono-code text-[10px] uppercase tracking-[0.2em] font-semibold mb-3"
                style={{ color: "var(--accent-brass)" }}
              >
                Executive Synthesis
              </div>
              <p
                className="font-serif-editorial text-xl sm:text-[1.35rem] leading-[1.6]"
                style={{ color: "var(--ink-primary)" }}
              >
                {renderInlineMarkdown(essay.executive_synthesis, "exec-syn")}
              </p>
            </section>

            {/* Mobile/Compact TOC Jump List */}
            <details
              className="lg:hidden archive-card p-4 max-w-3xl"
            >
              <summary
                className="cursor-pointer font-mono-code text-xs uppercase tracking-widest flex items-center gap-2"
                style={{ color: "var(--accent-brass)" }}
              >
                <List className="h-3.5 w-3.5" />
                Jump to section ({tocItems.length})
              </summary>
              <ul className="mt-3 space-y-1.5 pl-1">
                {tocItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleTocClick(item.id)}
                      className="text-sm text-left cursor-pointer hover:underline"
                      style={{ color: "var(--ink-secondary)" }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </details>

            {/* Essay Narrative Sections */}
            <div className="space-y-12 max-w-[70ch]">
              {essay.sections.map((section, idx) => (
                <section
                  key={section.id}
                  id={`sec-${section.id}`}
                  className="scroll-mt-24 space-y-4"
                >
                  <div className="space-y-1.5">
                    <div
                      className="font-mono-code text-[11px] uppercase tracking-[0.2em]"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      Section {roman}.{idx + 1}
                    </div>
                    <h2
                      className="font-display text-3xl sm:text-[2.15rem] font-semibold leading-tight"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      {section.heading}
                    </h2>
                  </div>
                  <MarkdownContent markdown={section.body_markdown} />
                </section>
              ))}
            </div>

            <div className="archive-rule max-w-5xl" />

            {/* Traditions Compared Grid */}
            {essay.traditions_compared.length > 0 && (
              <section
                id="traditions-compared"
                className="scroll-mt-24 space-y-5 max-w-5xl"
              >
                <div className="space-y-1">
                  <div
                    className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em]"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    <Scale className="h-3.5 w-3.5" />
                    Comparative Matrix
                  </div>
                  <h2 className="font-display text-3xl font-semibold">
                    Traditions Compared
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {essay.traditions_compared.map((trad, idx) => (
                    <div
                      key={`${trad.tradition}-${idx}`}
                      className="archive-card p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3
                            className="font-display text-xl font-semibold leading-snug"
                            style={{ color: "var(--ink-primary)" }}
                          >
                            {trad.tradition}
                          </h3>
                          <DomainPill domainId={trad.domain_id} />
                        </div>
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          {renderInlineMarkdown(trad.core_claim, `trad-${idx}`)}
                        </p>
                      </div>
                      {trad.key_source_ids.length > 0 && (
                        <div
                          className="flex flex-wrap gap-1.5 pt-3 border-t"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          {trad.key_source_ids.map((sid) => (
                            <CitationChip key={sid} sourceId={sid} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Where Sources Converge (Celadon Panel) */}
            {essay.convergences.length > 0 && (
              <section
                id="where-sources-converge"
                className="scroll-mt-24 space-y-5 max-w-5xl"
              >
                <div className="space-y-1">
                  <div
                    className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em]"
                    style={{ color: "var(--accent-celadon)" }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Cross-Domain Agreement
                  </div>
                  <h2 className="font-display text-3xl font-semibold">
                    Where Sources Converge
                  </h2>
                </div>
                <div className="space-y-4">
                  {essay.convergences.map((conv, idx) => (
                    <div
                      key={`${conv.title}-${idx}`}
                      className="rounded-xl border border-l-[3px] p-5 sm:p-6 space-y-3"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor:
                          "color-mix(in srgb, var(--accent-celadon) 28%, var(--border-hairline))",
                        borderLeftColor: "var(--accent-celadon)",
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h3
                          className="font-display text-xl sm:text-2xl font-semibold leading-snug"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {conv.title}
                        </h3>
                        <ConvergenceBadge tier={conv.tier} compact />
                      </div>
                      <p
                        className="text-sm sm:text-[0.96rem] leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {renderInlineMarkdown(conv.description, `conv-${idx}`)}
                      </p>
                      {conv.source_ids.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {conv.source_ids.map((sid) => (
                            <CitationChip key={sid} sourceId={sid} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Where Sources Contradict (Terracotta Split Position Cards) */}
            {essay.contradictions.length > 0 && (
              <section
                id="where-sources-contradict"
                className="scroll-mt-24 space-y-5 max-w-5xl"
              >
                <div className="space-y-1">
                  <div
                    className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em]"
                    style={{ color: "var(--accent-terracotta)" }}
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    Direct Fault Lines
                  </div>
                  <h2 className="font-display text-3xl font-semibold">
                    Where Sources Contradict
                  </h2>
                </div>
                <div className="space-y-5">
                  {essay.contradictions.map((contra, idx) => (
                    <div
                      key={`${contra.title}-${idx}`}
                      className="rounded-xl border border-l-[3px] p-5 sm:p-6 space-y-4"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor:
                          "color-mix(in srgb, var(--accent-terracotta) 28%, var(--border-hairline))",
                        borderLeftColor: "var(--accent-terracotta)",
                      }}
                    >
                      <div className="space-y-1.5">
                        <h3
                          className="font-display text-xl sm:text-2xl font-semibold leading-snug"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {contra.title}
                        </h3>
                        <p
                          className="text-sm sm:text-[0.95rem] leading-relaxed"
                          style={{ color: "var(--ink-secondary)" }}
                        >
                          {renderInlineMarkdown(contra.description, `contra-${idx}`)}
                        </p>
                      </div>

                      {/* Split Position A vs Position B cards */}
                      <div
                        className={`grid grid-cols-1 gap-3 ${
                          contra.positions.length >= 2 ? "md:grid-cols-2" : ""
                        }`}
                      >
                        {contra.positions.map((pos, pidx) => {
                          const posLetter = String.fromCharCode(65 + pidx);
                          return (
                            <div
                              key={`${pos.label}-${pidx}`}
                              className="rounded-lg border p-4 flex flex-col justify-between gap-3"
                              style={{
                                backgroundColor: "var(--bg-surface-subtle)",
                                borderColor:
                                  pidx === 0
                                    ? "color-mix(in srgb, var(--accent-terracotta) 30%, var(--border-hairline))"
                                    : "color-mix(in srgb, var(--accent-celestial) 32%, var(--border-hairline))",
                              }}
                            >
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="inline-flex h-5 w-5 items-center justify-center rounded font-mono-code text-[10px] font-bold shrink-0"
                                    style={{
                                      backgroundColor:
                                        pidx === 0
                                          ? "var(--accent-terracotta-soft)"
                                          : "var(--accent-celestial-soft)",
                                      color:
                                        pidx === 0
                                          ? "var(--accent-terracotta)"
                                          : "var(--accent-celestial)",
                                    }}
                                  >
                                    {posLetter}
                                  </span>
                                  <span
                                    className="text-xs font-mono-code uppercase tracking-wider font-semibold"
                                    style={{
                                      color:
                                        pidx === 0
                                          ? "var(--accent-terracotta)"
                                          : "var(--accent-celestial)",
                                    }}
                                  >
                                    Position {posLetter}
                                  </span>
                                </div>
                                <h4
                                  className="font-display text-lg font-semibold leading-snug"
                                  style={{ color: "var(--ink-primary)" }}
                                >
                                  {pos.label}
                                </h4>
                                <p
                                  className="text-sm leading-relaxed"
                                  style={{ color: "var(--ink-secondary)" }}
                                >
                                  {renderInlineMarkdown(
                                    pos.summary,
                                    `contra-${idx}-pos-${pidx}`
                                  )}
                                </p>
                              </div>
                              {pos.source_ids.length > 0 && (
                                <div
                                  className="flex flex-wrap gap-1.5 pt-2.5 border-t"
                                  style={{ borderColor: "var(--border-subtle)" }}
                                >
                                  {pos.source_ids.map((sid) => (
                                    <CitationChip key={sid} sourceId={sid} />
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="archive-rule max-w-5xl" />

            {/* Cited Sources & Related Entities Bibliography Footer */}
            <section
              id="bibliography-entities"
              className="scroll-mt-24 space-y-8 max-w-5xl"
            >
              {/* Related Entities */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                    Related Entities ({essay.related_entity_ids.length})
                  </h2>
                  <span
                    className="font-mono-code text-[10px] uppercase tracking-widest hidden sm:inline"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Click to open dossier
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {essay.related_entity_ids.map((eid) => (
                    <EntityChip key={eid} entityId={eid} />
                  ))}
                </div>
              </div>

              {/* Cited Sources */}
              <div className="archive-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                      Cited Sources ({essay.cited_source_ids.length})
                    </h2>
                    <p className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
                      Click any citation chip to inspect the full archival record and linked claims.
                    </p>
                  </div>
                  {essay.cited_source_ids.length > 24 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSources((prev) => !prev)}
                      className="rounded-full border px-3 py-1 font-mono-code text-[11px] cursor-pointer transition-colors"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--accent-brass-soft)",
                        color: "var(--accent-brass)",
                      }}
                    >
                      {showAllSources
                        ? "Show fewer"
                        : `Show all ${essay.cited_source_ids.length} sources`}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {visibleSources.map((sid) => (
                    <CitationChip key={sid} sourceId={sid} />
                  ))}
                </div>
              </div>
            </section>

            {/* Prev / Next Essay Navigation */}
            <nav
              aria-label="Adjacent essays"
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-5xl pt-2"
            >
              {prevEssay ? (
                <Link
                  to={`/questions/${prevEssay.slug}`}
                  className="archive-card archive-card-interactive p-5 flex flex-col gap-1.5 group"
                >
                  <span
                    className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Previous · Essay {toRomanNumeral(prevEssay.order)}
                  </span>
                  <span
                    className="font-display text-xl font-semibold group-hover:text-[var(--accent-brass)] transition-colors"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {prevEssay.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}

              {nextEssay ? (
                <Link
                  to={`/questions/${nextEssay.slug}`}
                  className="archive-card archive-card-interactive p-5 flex flex-col gap-1.5 sm:text-right sm:items-end group"
                >
                  <span
                    className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Next · Essay {toRomanNumeral(nextEssay.order)}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                  <span
                    className="font-display text-xl font-semibold group-hover:text-[var(--accent-brass)] transition-colors"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {nextEssay.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
            </nav>

            {/* Related Essays */}
            {relatedEssays.length > 0 && (
              <section className="space-y-4 max-w-5xl pb-8">
                <div
                  className="font-mono-code text-[10px] uppercase tracking-[0.2em]"
                  style={{ color: "var(--accent-brass)" }}
                >
                  Continue Reading · Related Essays
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {relatedEssays.map((rel) => (
                    <Link
                      key={rel.slug}
                      to={`/questions/${rel.slug}`}
                      className="archive-card archive-card-interactive p-4 flex flex-col justify-between gap-3 group"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono-code text-[10px] uppercase tracking-wider font-semibold"
                            style={{ color: "var(--accent-brass)" }}
                          >
                            Essay {toRomanNumeral(rel.order)}
                          </span>
                          <ConvergenceBadge
                            tier={rel.dominant_convergence_tier}
                            compact
                          />
                        </div>
                        <h3
                          className="font-display text-lg font-semibold leading-snug group-hover:text-[var(--accent-brass)] transition-colors"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {rel.title}
                        </h3>
                      </div>
                      <span
                        className="font-mono-code text-[10px] tabular-nums"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {rel.reading_time_minutes} min · {rel.cited_source_ids.length} sources
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}

export default EssayReaderPage;
