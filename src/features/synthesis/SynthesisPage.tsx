import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  GitBranch,
  Info,
  Scale,
  Sparkles,
  Split,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import { MarkdownContent } from "../essays/MarkdownContent";

function getStrengthStyle(strength: string): {
  color: string;
  bg: string;
  border: string;
} {
  const lower = strength.toLowerCase();
  if (lower.includes("high")) {
    return {
      color: "var(--accent-celadon)",
      bg: "var(--accent-celadon-soft)",
      border: "color-mix(in srgb, var(--accent-celadon) 38%, transparent)",
    };
  }
  if (lower.includes("split") || lower.includes("contested")) {
    return {
      color: "var(--accent-terracotta)",
      bg: "var(--accent-terracotta-soft)",
      border: "color-mix(in srgb, var(--accent-terracotta) 38%, transparent)",
    };
  }
  return {
    color: "var(--accent-brass)",
    bg: "var(--accent-brass-soft)",
    border: "color-mix(in srgb, var(--accent-brass) 38%, transparent)",
  };
}

export function SynthesisPage() {
  const { synthesis, loadSynthesis, loadCatalog, loadEntities } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [epistemicOpen, setEpistemicOpen] = useState(false);

  useEffect(() => {
    void loadSynthesis();
    void loadCatalog();
    void loadEntities();
  }, [loadSynthesis, loadCatalog, loadEntities]);

  const answers = synthesis?.answers ?? [];
  const requestedSlug = searchParams.get("q");

  const activeAnswer = useMemo(() => {
    if (answers.length === 0) return null;
    if (requestedSlug) {
      const match = answers.find((a) => a.slug === requestedSlug || a.id === requestedSlug);
      if (match) return match;
    }
    return answers[0];
  }, [answers, requestedSlug]);

  // Reset collapsible epistemic note when switching questions
  useEffect(() => {
    setEpistemicOpen(false);
  }, [activeAnswer?.slug]);

  const selectQuestion = (slug: string) => {
    setSearchParams({ q: slug }, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!synthesis || !activeAnswer) {
    return <LoadingState label="Compiling the Grand Synthesis across 15 traditions…" />;
  }

  const activeIdx = answers.findIndex((a) => a.id === activeAnswer.id);
  const prevAnswer = activeIdx > 0 ? answers[activeIdx - 1] : null;
  const nextAnswer = activeIdx >= 0 && activeIdx < answers.length - 1 ? answers[activeIdx + 1] : null;
  const strengthStyle = getStrengthStyle(activeAnswer.consensus_strength);

  const graphUrl = `/graph?entities=${encodeURIComponent(
    activeAnswer.graph_focus_entities.join(",")
  )}&mode=entities&question=${encodeURIComponent(activeAnswer.core_question_id)}`;

  return (
    <div className="animate-fade-rise">
      {/* ── HERO BANNER ──────────────────────────────────────────────────── */}
      <section
        className="border-b observatory-hero-bg"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pt-10 pb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono-code text-[11px] uppercase tracking-[0.14em]"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Flagship Cross-Tradition Synthesis</span>
              <span className="opacity-50">·</span>
              <span>{synthesis.total_answers} Great Questions</span>
              <span className="opacity-50">·</span>
              <span>{synthesis.total_attributions} Attributions</span>
            </div>

            <Link
              to="/graph?mode=entities"
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:brightness-110"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--ink-primary)",
              }}
            >
              <GitBranch className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
              Open Full Entity Graph
            </Link>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.06]">
            {synthesis.title}
          </h1>

          <p
            className="text-sm sm:text-base leading-relaxed max-w-4xl"
            style={{ color: "var(--ink-secondary)" }}
          >
            {synthesis.intro_note}
          </p>
        </div>
      </section>

      {/* ── STICKY 10-QUESTION SELECTOR BAR ──────────────────────────────── */}
      <div
        className="sticky top-[60px] z-30 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--bg-glass)",
        }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {answers.map((ans) => {
              const isActive = ans.id === activeAnswer.id;
              return (
                <button
                  key={ans.id}
                  type="button"
                  onClick={() => selectQuestion(ans.slug)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer"
                  style={{
                    borderColor: isActive
                      ? "var(--accent-brass)"
                      : "var(--border-hairline)",
                    backgroundColor: isActive
                      ? "var(--accent-brass-soft)"
                      : "var(--bg-surface)",
                    color: isActive ? "var(--accent-brass)" : "var(--ink-secondary)",
                  }}
                >
                  <span className="font-mono-code text-[10px] opacity-75">
                    {String(ans.order).padStart(2, "0")}
                  </span>
                  <span>{ans.short_label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── ACTIVE QUESTION CONTENT ──────────────────────────────────────── */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Question Header + Consensus Headline Card */}
        <section className="archive-card p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-code text-xs font-semibold uppercase tracking-widest"
                style={{ color: "var(--accent-brass)" }}
              >
                Question {String(activeAnswer.order).padStart(2, "0")} of {answers.length}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-medium"
                style={{
                  color: strengthStyle.color,
                  backgroundColor: strengthStyle.bg,
                  borderColor: strengthStyle.border,
                }}
              >
                <Scale className="h-3 w-3" />
                {activeAnswer.consensus_strength}
              </span>
            </div>

            <Link
              to={graphUrl}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all hover:brightness-110"
              style={{
                backgroundColor: "var(--accent-brass)",
                color: "#0B0D12",
              }}
            >
              <GitBranch className="h-4 w-4" />
              Explore Entity Network in Graph ({activeAnswer.graph_focus_entities.length} entities)
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
            {activeAnswer.question}
          </h2>

          {/* Corpus Consensus Headline Callout */}
          <div
            className="rounded-xl border-l-4 p-4 sm:p-5"
            style={{
              borderLeftColor: "var(--accent-brass)",
              backgroundColor: "var(--bg-surface-subtle)",
              borderTop: "1px solid var(--border-hairline)",
              borderRight: "1px solid var(--border-hairline)",
              borderBottom: "1px solid var(--border-hairline)",
            }}
          >
            <div
              className="font-mono-code text-[10px] uppercase tracking-[0.16em] mb-1.5"
              style={{ color: "var(--accent-brass)" }}
            >
              Corpus Consensus Headline
            </div>
            <p
              className="font-display text-lg sm:text-xl font-medium leading-snug"
              style={{ color: "var(--ink-primary)" }}
            >
              {activeAnswer.corpus_consensus_headline}
            </p>
          </div>

          {/* Aligned Domains Strip */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span
              className="font-mono-code text-[10px] uppercase tracking-widest mr-1"
              style={{ color: "var(--ink-muted)" }}
            >
              Aligned Domains ({activeAnswer.alignment_domains.length}):
            </span>
            {activeAnswer.alignment_domains.map((domId) => (
              <Link key={domId} to={`/graph?domain=${encodeURIComponent(domId)}`}>
                <DomainPill
                  domainId={domId}
                  className="hover:brightness-110 transition-all"
                />
              </Link>
            ))}
          </div>
        </section>

        {/* Full Consensus Answer Body */}
        <section className="archive-card p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: "var(--border-hairline)" }}>
            <BookOpen className="h-4 w-4" style={{ color: "var(--accent-brass)" }} />
            <h3 className="font-display text-xl sm:text-2xl font-semibold">
              Cross-Tradition Corpus Consensus Answer
            </h3>
          </div>
          <MarkdownContent
            markdown={activeAnswer.consensus_answer_markdown}
            className="max-w-4xl"
          />
        </section>

        {/* Side-by-Side: Where the Corpus Agrees vs. Where the Corpus Splits */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Where the Corpus Agrees (Celadon) */}
          <div
            className="archive-card p-6 space-y-4"
            style={{
              borderColor: "color-mix(in srgb, var(--accent-celadon) 34%, var(--border-hairline))",
            }}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" style={{ color: "var(--accent-celadon)" }} />
              <h3
                className="font-display text-xl sm:text-2xl font-semibold"
                style={{ color: "var(--accent-celadon)" }}
              >
                Where the Corpus Agrees
              </h3>
            </div>
            <ul className="space-y-3">
              {activeAnswer.key_agreements.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border p-3.5 text-sm leading-relaxed"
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
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Where the Corpus Splits (Terracotta) */}
          <div
            className="archive-card p-6 space-y-4"
            style={{
              borderColor: "color-mix(in srgb, var(--accent-terracotta) 34%, var(--border-hairline))",
            }}
          >
            <div className="flex items-center gap-2">
              <Split className="h-5 w-5" style={{ color: "var(--accent-terracotta)" }} />
              <h3
                className="font-display text-xl sm:text-2xl font-semibold"
                style={{ color: "var(--accent-terracotta)" }}
              >
                Where the Corpus Splits
              </h3>
            </div>
            <div className="space-y-3.5">
              {activeAnswer.internal_contradictions.map((contra, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border p-4 space-y-2.5"
                  style={{
                    borderColor: "color-mix(in srgb, var(--accent-terracotta) 28%, transparent)",
                    backgroundColor: "var(--accent-terracotta-soft)",
                  }}
                >
                  <div
                    className="font-display text-base font-semibold"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {contra.fault_line}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs leading-relaxed">
                    <div
                      className="rounded-md border p-2.5"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <div
                        className="font-mono-code text-[10px] uppercase tracking-wider mb-1 font-semibold"
                        style={{ color: "var(--accent-celadon)" }}
                      >
                        Camp A
                      </div>
                      {contra.side_a}
                    </div>
                    <div
                      className="rounded-md border p-2.5"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <div
                        className="font-mono-code text-[10px] uppercase tracking-wider mb-1 font-semibold"
                        style={{ color: "var(--accent-terracotta)" }}
                      >
                        Camp B
                      </div>
                      {contra.side_b}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* "Who Said What" Attribution Table */}
        <section className="archive-card p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--border-hairline)" }}>
            <div>
              <div
                className="font-mono-code text-[11px] uppercase tracking-[0.14em]"
                style={{ color: "var(--accent-brass)" }}
              >
                Primary Source Attribution Ledger
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
                Who Said What ({activeAnswer.who_said_what.length} Voices &amp; Traditions)
              </h3>
            </div>
            <Link
              to={graphUrl}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:brightness-110"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--accent-brass)",
              }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Visualize These Entities in Graph
            </Link>
          </div>

          <div className="space-y-3">
            {activeAnswer.who_said_what.map((entry, idx) => (
              <div
                key={`${entry.source_id}-${idx}`}
                className="rounded-xl border p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start transition-colors"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                }}
              >
                {/* Tradition / Voice + Domain */}
                <div className="lg:col-span-3 space-y-2">
                  <div
                    className="font-display text-base font-semibold leading-snug"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {entry.tradition_or_voice}
                  </div>
                  <DomainPill domainId={entry.domain_id} />
                </div>

                {/* Statement */}
                <div
                  className="lg:col-span-5 text-sm leading-relaxed"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {entry.statement}
                </div>

                {/* Primary Source + Linked Entities */}
                <div className="lg:col-span-4 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <CitationChip sourceId={entry.source_id} />
                  </div>
                  {entry.entity_ids.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.entity_ids.map((eid) => (
                        <EntityChip key={eid} entityId={eid} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Graph Focus Entities + Full Cited Sources Footer */}
          <div
            className="pt-4 border-t space-y-3"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 font-mono-code text-[10px] uppercase tracking-widest mr-1"
                style={{ color: "var(--ink-muted)" }}
              >
                <Sparkles className="h-3 w-3" style={{ color: "var(--accent-celestial)" }} />
                Graph Focus Entities ({activeAnswer.graph_focus_entities.length}):
              </span>
              {activeAnswer.graph_focus_entities.map((eid) => (
                <EntityChip key={eid} entityId={eid} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 font-mono-code text-[10px] uppercase tracking-widest mr-1"
                style={{ color: "var(--ink-muted)" }}
              >
                <BookOpen className="h-3 w-3" style={{ color: "var(--accent-brass)" }} />
                All Cited Sources ({activeAnswer.cited_source_ids.length}):
              </span>
              {activeAnswer.cited_source_ids.map((sid) => (
                <CitationChip key={sid} sourceId={sid} />
              ))}
            </div>
          </div>
        </section>

        {/* Subtle Collapsible External Epistemic Context Disclosure */}
        <section
          className="rounded-xl border overflow-hidden"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setEpistemicOpen((o) => !o)}
            className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left cursor-pointer transition-colors hover:brightness-105"
            aria-expanded={epistemicOpen}
          >
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" style={{ color: "var(--ink-muted)" }} />
              <span
                className="font-mono-code text-xs uppercase tracking-wider font-medium"
                style={{ color: "var(--ink-secondary)" }}
              >
                External Epistemic Context (Mainstream Scientific &amp; Historical Baseline)
              </span>
            </div>
            {epistemicOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0" style={{ color: "var(--ink-muted)" }} />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: "var(--ink-muted)" }} />
            )}
          </button>
          {epistemicOpen && (
            <div
              className="px-5 pb-4 pt-1 text-sm leading-relaxed border-t"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-secondary)",
              }}
            >
              {activeAnswer.external_epistemic_note}
            </div>
          )}
        </section>

        {/* Previous / Next Question Navigation */}
        <nav
          aria-label="Synthesis question navigation"
          className="flex flex-wrap items-center justify-between gap-4 pt-2"
        >
          {prevAnswer ? (
            <button
              type="button"
              onClick={() => selectQuestion(prevAnswer.slug)}
              className="archive-card archive-card-interactive px-4 py-3 text-left flex items-center gap-3 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" style={{ color: "var(--accent-brass)" }} />
              <div>
                <div className="font-mono-code text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Previous · Q{String(prevAnswer.order).padStart(2, "0")}
                </div>
                <div className="text-sm font-medium" style={{ color: "var(--ink-primary)" }}>
                  {prevAnswer.short_label}
                </div>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextAnswer ? (
            <button
              type="button"
              onClick={() => selectQuestion(nextAnswer.slug)}
              className="archive-card archive-card-interactive px-4 py-3 text-right flex items-center gap-3 cursor-pointer ml-auto"
            >
              <div>
                <div className="font-mono-code text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                  Next · Q{String(nextAnswer.order).padStart(2, "0")}
                </div>
                <div className="text-sm font-medium" style={{ color: "var(--ink-primary)" }}>
                  {nextAnswer.short_label}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" style={{ color: "var(--accent-brass)" }} />
            </button>
          ) : (
            <div />
          )}
        </nav>
      </div>
    </div>
  );
}
