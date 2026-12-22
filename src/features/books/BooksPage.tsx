import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  FileText,
  Layers,
  ListChecks,
  Scale,
  Sparkles,
  Target,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import { ConvergenceBadge } from "../../components/ConvergenceBadge";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import { CORE_QUESTION_LABELS } from "../../types/data";
import { MarkdownPreviewModal } from "./MarkdownPreviewModal";

const ROMAN = ["I", "II", "III", "IV", "V"];

export function BooksPage() {
  const {
    books,
    loadBooks,
    loadCatalog,
    loadEntities,
    loadClaims,
    claimById,
  } = useData();

  const [searchParams, setSearchParams] = useSearchParams();
  const bookParam = searchParams.get("book");
  const [expandedChapters, setExpandedChapters] = useState<Set<number>>(
    () => new Set([1])
  );
  const [expandedClaimChapters, setExpandedClaimChapters] = useState<Set<number>>(
    () => new Set()
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void loadBooks();
    void loadCatalog();
    void loadEntities();
    void loadClaims();
  }, [loadBooks, loadCatalog, loadEntities, loadClaims]);

  const sortedBooks = useMemo(() => {
    if (!books) return [];
    return [...books.books].sort((a, b) => a.order - b.order);
  }, [books]);

  const activeBook = useMemo(() => {
    if (sortedBooks.length === 0) return undefined;
    if (bookParam) {
      const matched = sortedBooks.find(
        (b) => b.slug === bookParam || b.id === bookParam
      );
      if (matched) return matched;
    }
    return sortedBooks[0];
  }, [sortedBooks, bookParam]);

  // Reset chapter accordion & copy feedback whenever the active book changes
  useEffect(() => {
    setExpandedChapters(new Set([1]));
    setExpandedClaimChapters(new Set());
    setCopied(false);
  }, [activeBook?.id]);

  // Sync ?book=<slug> when selecting a volume
  const selectBook = (id: string) => {
    const target = sortedBooks.find((b) => b.id === id);
    if (!target) return;
    const next = new URLSearchParams(searchParams);
    next.set("book", target.slug);
    setSearchParams(next, { replace: true });
  };

  const toggleChapter = (num: number) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const toggleChapterClaims = (num: number) => {
    setExpandedClaimChapters((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const handleCopyMarkdown = async () => {
    if (!activeBook) return;
    try {
      await navigator.clipboard.writeText(activeBook.markdown_content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback
      const ta = document.createElement("textarea");
      ta.value = activeBook.markdown_content;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleDownloadMarkdown = () => {
    if (!activeBook) return;
    const filename =
      activeBook.markdown_path.split("/").pop() || `${activeBook.slug}.md`;
    const blob = new Blob([activeBook.markdown_content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!books || !activeBook) {
    return <LoadingState label="Loading 5 book blueprints & markdown editions…" />;
  }

  const allChaptersExpanded =
    expandedChapters.size === activeBook.chapters.length;
  const totalBookClaims = activeBook.chapters.reduce(
    (s, ch) => s + ch.key_claim_ids.length,
    0
  );
  const totalBookSources = new Set(
    activeBook.chapters.flatMap((ch) => ch.key_source_ids)
  ).size;

  return (
    <div className="min-h-screen">
      {/* Studio Header */}
      <section
        className="observatory-hero-bg border-b"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-12 pb-8 sm:pt-14 sm:pb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 animate-fade-rise">
            <div className="max-w-3xl space-y-3.5">
              <div
                className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.2em]"
                style={{ color: "var(--accent-brass)" }}
              >
                <BookMarked className="h-3.5 w-3.5" />
                Editorial Blueprint Studio · Volumes I–V
              </div>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08]"
                style={{ color: "var(--ink-primary)" }}
              >
                Five-Book Comparative Series
              </h1>
              <p
                className="text-base sm:text-lg leading-relaxed max-w-2xl"
                style={{ color: "var(--ink-secondary)" }}
              >
                Publication-ready chapter blueprints grounded in the knowledge
                graph—complete with epistemic stances, section outlines, source
                citations, claim anchors, and downloadable markdown editions.
              </p>
            </div>

            <div className="flex items-center gap-4 font-mono-code text-xs tabular-nums shrink-0">
              <div className="archive-card px-4 py-2.5 text-center">
                <div className="font-display text-2xl font-semibold leading-none" style={{ color: "var(--accent-brass)" }}>
                  {books.total_books}
                </div>
                <div className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--ink-muted)" }}>
                  Books
                </div>
              </div>
              <div className="archive-card px-4 py-2.5 text-center">
                <div className="font-display text-2xl font-semibold leading-none" style={{ color: "var(--ink-primary)" }}>
                  {books.total_chapters}
                </div>
                <div className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--ink-muted)" }}>
                  Chapters
                </div>
              </div>
              <div className="archive-card px-4 py-2.5 text-center">
                <div className="font-display text-2xl font-semibold leading-none" style={{ color: "var(--ink-primary)" }}>
                  {books.total_words.toLocaleString()}
                </div>
                <div className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--ink-muted)" }}>
                  Blueprint Words
                </div>
              </div>
            </div>
          </div>

          {/* 5-Volume Selector Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {sortedBooks.map((book) => {
              const isActive = book.id === activeBook.id;
              const roman = ROMAN[book.order - 1] || String(book.order);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => selectBook(book.id)}
                  className="relative rounded-xl border p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5"
                  style={{
                    backgroundColor: isActive
                      ? "var(--bg-surface-elevated)"
                      : "var(--bg-surface)",
                    borderColor: isActive
                      ? "var(--accent-brass)"
                      : "var(--border-hairline)",
                    boxShadow: isActive ? "var(--shadow-card)" : "none",
                  }}
                >
                  {isActive && (
                    <span
                      className="absolute top-0 left-3 right-3 h-[2px] rounded-b"
                      style={{ backgroundColor: "var(--accent-brass)" }}
                    />
                  )}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-code text-[10px] uppercase tracking-[0.18em] font-semibold"
                        style={{
                          color: isActive
                            ? "var(--accent-brass)"
                            : "var(--ink-muted)",
                        }}
                      >
                        Vol. {roman}
                      </span>
                      <span
                        className="font-mono-code text-[10px] tabular-nums"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {book.chapters.length} ch
                      </span>
                    </div>
                    <div
                      className="font-display text-lg font-semibold leading-snug line-clamp-2"
                      style={{
                        color: isActive
                          ? "var(--ink-primary)"
                          : "var(--ink-secondary)",
                      }}
                    >
                      {book.title}
                    </div>
                  </div>
                  <div
                    className="font-mono-code text-[10px] tabular-nums"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {book.word_count.toLocaleString()} words blueprint
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Book Studio Workspace */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-10 pb-20 space-y-8">
        {/* Book Hero Metadata Header + Action Buttons */}
        <div
          key={activeBook.id}
          className="archive-card p-6 sm:p-8 space-y-6 animate-fade-rise"
        >
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="font-mono-code text-xs uppercase tracking-[0.2em] font-semibold"
                  style={{ color: "var(--accent-brass)" }}
                >
                  Volume {ROMAN[activeBook.order - 1] || activeBook.order} of {books.total_books}
                </span>
                <span style={{ color: "var(--border-strong)" }}>·</span>
                <span
                  className="inline-flex items-center gap-1 font-mono-code text-xs tabular-nums"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  <Target className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
                  Target: {activeBook.target_word_count}
                </span>
              </div>
              <h2
                className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-tight"
                style={{ color: "var(--ink-primary)" }}
              >
                {activeBook.title}
              </h2>
              <p
                className="font-serif-editorial text-lg sm:text-xl italic leading-snug"
                style={{ color: "var(--ink-secondary)" }}
              >
                {activeBook.subtitle}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-mono-code text-xs font-medium cursor-pointer transition-all hover:brightness-110"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                <Eye className="h-4 w-4" />
                Preview Full Markdown
              </button>
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-mono-code text-xs font-medium cursor-pointer transition-all hover:bg-[var(--bg-surface-elevated)]"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                  color: copied ? "var(--accent-celadon)" : "var(--ink-primary)",
                }}
              >
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Copied!" : "Copy Markdown"}
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-mono-code text-xs font-medium cursor-pointer transition-all hover:bg-[var(--bg-surface-elevated)]"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                  color: "var(--ink-primary)",
                }}
              >
                <Download className="h-4 w-4" />
                Download .md
              </button>
            </div>
          </div>

          {/* Editorial Stance & Metadata Grid */}
          <div
            className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 pt-5 border-t"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div
              className="rounded-xl border border-l-[3px] p-4 sm:p-5 space-y-2"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-subtle)",
                borderLeftColor: "var(--accent-brass)",
              }}
            >
              <div
                className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-[0.18em] font-semibold"
                style={{ color: "var(--accent-brass)" }}
              >
                <Scale className="h-3.5 w-3.5" />
                Editorial Stance
              </div>
              <p
                className="text-sm leading-relaxed"
                style={{ color: "var(--ink-secondary)" }}
              >
                {activeBook.editorial_stance}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div
                  className="rounded-lg border px-3 py-2.5"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="font-mono-code text-lg font-semibold tabular-nums" style={{ color: "var(--ink-primary)" }}>
                    {activeBook.word_count.toLocaleString()}
                  </div>
                  <div className="font-mono-code text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    Outline Words
                  </div>
                </div>
                <div
                  className="rounded-lg border px-3 py-2.5"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="font-mono-code text-lg font-semibold tabular-nums" style={{ color: "var(--ink-primary)" }}>
                    {totalBookSources}
                  </div>
                  <div className="font-mono-code text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    Key Sources
                  </div>
                </div>
                <div
                  className="rounded-lg border px-3 py-2.5"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="font-mono-code text-lg font-semibold tabular-nums" style={{ color: "var(--ink-primary)" }}>
                    {totalBookClaims}
                  </div>
                  <div className="font-mono-code text-[10px] uppercase" style={{ color: "var(--ink-muted)" }}>
                    Claim Links
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="font-mono-code text-[10px] uppercase tracking-wider mr-1"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Questions:
                  </span>
                  {activeBook.core_questions.map((qid) => (
                    <span
                      key={qid}
                      className="rounded border px-2 py-0.5 font-mono-code text-[10px]"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-secondary)",
                      }}
                    >
                      {CORE_QUESTION_LABELS[qid] || qid}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="font-mono-code text-[10px] uppercase tracking-wider mr-1"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Domains:
                  </span>
                  {activeBook.primary_domains.map((dom) => (
                    <DomainPill key={dom} domainId={dom} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chapters Accordion + Sidebar */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
          {/* Chapter-by-Chapter Explorer */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div
                  className="font-mono-code text-[10px] uppercase tracking-[0.2em]"
                  style={{ color: "var(--accent-brass)" }}
                >
                  Interactive Architecture
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold">
                  Chapter-by-Chapter Blueprint ({activeBook.chapters.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (allChaptersExpanded) {
                    setExpandedChapters(new Set());
                  } else {
                    setExpandedChapters(
                      new Set(activeBook.chapters.map((c) => c.number))
                    );
                  }
                }}
                className="rounded-full border px-3 py-1 font-mono-code text-[11px] cursor-pointer transition-colors hover:bg-[var(--bg-surface-elevated)]"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--ink-secondary)",
                }}
              >
                {allChaptersExpanded ? "Collapse all" : "Expand all chapters"}
              </button>
            </div>

            <div className="space-y-3">
              {activeBook.chapters.map((chapter) => {
                const isOpen = expandedChapters.has(chapter.number);
                const claimsOpen = expandedClaimChapters.has(chapter.number);
                const numLabel = String(chapter.number).padStart(2, "0");

                return (
                  <div
                    key={chapter.number}
                    className="archive-card overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChapter(chapter.number)}
                      className="w-full text-left p-5 flex items-start justify-between gap-4 cursor-pointer transition-colors hover:bg-[var(--bg-surface-elevated)]/40"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <span
                          className="font-mono-code text-sm font-semibold tabular-nums rounded-lg border px-2.5 py-1.5 shrink-0"
                          style={{
                            borderColor: isOpen
                              ? "var(--border-strong)"
                              : "var(--border-hairline)",
                            backgroundColor: isOpen
                              ? "var(--accent-brass-soft)"
                              : "var(--bg-surface-subtle)",
                            color: isOpen
                              ? "var(--accent-brass)"
                              : "var(--ink-secondary)",
                          }}
                        >
                          {numLabel}
                        </span>
                        <div className="space-y-1 min-w-0">
                          <h4
                            className="font-display text-xl sm:text-2xl font-semibold leading-snug"
                            style={{ color: "var(--ink-primary)" }}
                          >
                            {chapter.title}
                          </h4>
                          {!isOpen && (
                            <p
                              className="text-xs sm:text-sm line-clamp-2 leading-relaxed"
                              style={{ color: "var(--ink-secondary)" }}
                            >
                              {chapter.summary}
                            </p>
                          )}
                          <div
                            className="flex flex-wrap items-center gap-3 pt-1 font-mono-code text-[10px] tabular-nums"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            <span>{chapter.sections.length} sections</span>
                            <span>{chapter.key_source_ids.length} sources</span>
                            <span>{chapter.key_claim_ids.length} key claims</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className="mt-1 flex h-8 w-8 items-center justify-center rounded-full border shrink-0"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--accent-brass)",
                        }}
                      >
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <div
                        className="border-t p-5 sm:p-6 space-y-6"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface-subtle)",
                        }}
                      >
                        {/* Summary */}
                        <p
                          className="text-sm sm:text-[0.95rem] leading-[1.75]"
                          style={{ color: "var(--ink-primary)" }}
                        >
                          {chapter.summary}
                        </p>

                        {/* Convergence Focus Note */}
                        {chapter.convergence_focus && (
                          <div
                            className="rounded-lg border border-l-[3px] p-4 space-y-1"
                            style={{
                              backgroundColor: "var(--accent-celadon-soft)",
                              borderColor:
                                "color-mix(in srgb, var(--accent-celadon) 30%, transparent)",
                              borderLeftColor: "var(--accent-celadon)",
                            }}
                          >
                            <div
                              className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                              style={{ color: "var(--accent-celadon)" }}
                            >
                              <Layers className="h-3.5 w-3.5" />
                              Convergence Focus
                            </div>
                            <p
                              className="text-xs sm:text-sm leading-relaxed"
                              style={{ color: "var(--ink-primary)" }}
                            >
                              {chapter.convergence_focus}
                            </p>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {/* Section Outline */}
                          <div className="space-y-2.5">
                            <div
                              className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                              style={{ color: "var(--accent-brass)" }}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Section Outline ({chapter.sections.length})
                            </div>
                            <ol
                              className="space-y-2 border-l pl-3.5"
                              style={{ borderColor: "var(--border-strong)" }}
                            >
                              {chapter.sections.map((sec, si) => (
                                <li
                                  key={si}
                                  className="text-xs sm:text-sm leading-relaxed"
                                  style={{ color: "var(--ink-secondary)" }}
                                >
                                  {sec}
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Key Questions Explored */}
                          <div className="space-y-2.5">
                            <div
                              className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest font-semibold"
                              style={{ color: "var(--accent-celestial)" }}
                            >
                              <ListChecks className="h-3.5 w-3.5" />
                              Key Questions Explored
                            </div>
                            <ul className="space-y-2">
                              {chapter.key_questions_explored.map((q, qi) => (
                                <li
                                  key={qi}
                                  className="flex items-start gap-2 text-xs sm:text-sm leading-relaxed"
                                  style={{ color: "var(--ink-secondary)" }}
                                >
                                  <span
                                    className="font-mono-code text-xs mt-0.5 shrink-0"
                                    style={{ color: "var(--accent-celestial)" }}
                                  >
                                    ?
                                  </span>
                                  <span>{q}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Key Sources */}
                        {chapter.key_source_ids.length > 0 && (
                          <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                            <div
                              className="font-mono-code text-[10px] uppercase tracking-widest"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              Key Sources ({chapter.key_source_ids.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {chapter.key_source_ids.map((sid) => (
                                <CitationChip key={sid} sourceId={sid} />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Key Claims Count + Expandable Previews */}
                        {chapter.key_claim_ids.length > 0 && (
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => toggleChapterClaims(chapter.number)}
                              className="inline-flex items-center gap-1.5 font-mono-code text-[11px] rounded-full border px-3 py-1 cursor-pointer transition-colors"
                              style={{
                                borderColor: "var(--border-hairline)",
                                backgroundColor: "var(--bg-surface)",
                                color: "var(--ink-secondary)",
                              }}
                            >
                              <Sparkles
                                className="h-3 w-3"
                                style={{ color: "var(--accent-brass)" }}
                              />
                              {claimsOpen ? "Hide" : "Inspect"} {chapter.key_claim_ids.length} Key Claims
                              {claimsOpen ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                            </button>

                            {claimsOpen && (
                              <div className="grid grid-cols-1 gap-2">
                                {chapter.key_claim_ids.map((cid) => {
                                  const claim = claimById.get(cid);
                                  return (
                                    <div
                                      key={cid}
                                      className="rounded-lg border p-3 space-y-1"
                                      style={{
                                        backgroundColor: "var(--bg-surface)",
                                        borderColor: "var(--border-subtle)",
                                      }}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span
                                          className="text-xs font-semibold"
                                          style={{ color: "var(--ink-primary)" }}
                                        >
                                          {claim ? claim.claim_title : cid}
                                        </span>
                                        {claim?.convergence_tier ? (
                                          <ConvergenceBadge
                                            tier={claim.convergence_tier}
                                            compact
                                          />
                                        ) : (
                                          <span
                                            className="font-mono-code text-[10px]"
                                            style={{ color: "var(--ink-muted)" }}
                                          >
                                            {cid}
                                          </span>
                                        )}
                                      </div>
                                      {claim && (
                                        <p
                                          className="text-xs leading-relaxed line-clamp-2"
                                          style={{ color: "var(--ink-secondary)" }}
                                        >
                                          {claim.claim_text}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Sidebar: Key Entities + Research Gaps */}
          <aside className="space-y-5 xl:sticky xl:top-24">
            {/* Key Entities */}
            <div className="archive-card p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-[0.18em] font-semibold"
                  style={{ color: "var(--accent-celestial)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Key Entities ({activeBook.key_entities.length})
                </div>
              </div>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Click any entity to open its cross-domain dossier drawer.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeBook.key_entities.map((eid) => (
                  <EntityChip key={eid} entityId={eid} />
                ))}
              </div>
            </div>

            {/* Research Gaps & Next Steps */}
            <div
              className="archive-card p-5 space-y-3.5 border-l-[3px]"
              style={{ borderLeftColor: "var(--accent-terracotta)" }}
            >
              <div
                className="inline-flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-[0.18em] font-semibold"
                style={{ color: "var(--accent-terracotta)" }}
              >
                <AlertCircle className="h-3.5 w-3.5" />
                Research Gaps &amp; Next Steps ({activeBook.research_gaps_and_next_steps.length})
              </div>
              <ol className="space-y-3">
                {activeBook.research_gaps_and_next_steps.map((gap, gi) => (
                  <li
                    key={gi}
                    className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-relaxed"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    <span
                      className="font-mono-code text-[10px] font-semibold rounded px-1.5 py-0.5 shrink-0 mt-0.5"
                      style={{
                        backgroundColor: "var(--accent-terracotta-soft)",
                        color: "var(--accent-terracotta)",
                      }}
                    >
                      {gi + 1}
                    </span>
                    <span>{gap}</span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </section>

      {/* Markdown Preview Modal */}
      {previewOpen && (
        <MarkdownPreviewModal
          book={activeBook}
          onClose={() => setPreviewOpen(false)}
          onCopy={handleCopyMarkdown}
          onDownload={handleDownloadMarkdown}
          copied={copied}
        />
      )}
    </div>
  );
}

export default BooksPage;
