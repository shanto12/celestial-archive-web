import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Globe,
  HardDrive,
  RotateCcw,
  Search,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { DomainPill } from "../../components/DomainPill";
import { LoadingState } from "../../components/LoadingState";
import {
  ALL_DOMAIN_IDS,
  DOMAIN_SHORT_LABELS,
  EPISTEMIC_LABELS,
  SOURCE_TYPE_LABELS,
  type DomainId,
  type PriorityTier,
  type RegistryItemType,
  type RegistryTopicLevel,
  type SourceType,
} from "../../types/data";

type RegistryTab = "topics" | "items" | "sources";

const PAGE_SIZE = 50;

const TOPIC_LEVEL_ORDER: RegistryTopicLevel[] = [
  "L1_domain",
  "L2_subject",
  "core_question",
  "convergence_cluster",
  "cosmology_stratum",
  "timeline_era",
  "rabbit_hole",
  "deep_dive",
];

const TOPIC_LEVEL_META: Record<
  RegistryTopicLevel,
  { label: string; color: string }
> = {
  L1_domain: { label: "L1 Domain", color: "#C9A45C" },
  L2_subject: { label: "L2 Subject", color: "#5FA8A3" },
  core_question: { label: "Core Question", color: "#7E93C9" },
  convergence_cluster: { label: "Convergence Cluster", color: "#A78BFA" },
  cosmology_stratum: { label: "Cosmology Stratum", color: "#D98A54" },
  timeline_era: { label: "Timeline Era", color: "#6BB89F" },
  rabbit_hole: { label: "Rabbit Hole", color: "#C96A5B" },
  deep_dive: { label: "Level-5 Deep Dive", color: "#5CA4C9" },
};

const ITEM_TYPE_ORDER: RegistryItemType[] = [
  "source",
  "entity",
  "claim",
  "cosmology_model",
  "timeline_event",
  "convergence_cluster",
  "essay",
  "book",
  "book_chapter",
  "rabbit_hole",
  "deep_dive",
  "exploratory_topic",
  "channeled_being",
  "ascended_master_angel",
  "nhi_species_civilization",
  "person",
  "landmark_session",
];

const ITEM_TYPE_LABELS: Record<RegistryItemType, string> = {
  source: "Sources",
  entity: "Entities",
  claim: "Claims",
  cosmology_model: "Cosmology Models",
  timeline_event: "Timeline Events",
  convergence_cluster: "Convergence Clusters",
  essay: "Essays",
  book: "Books",
  book_chapter: "Book Chapters",
  rabbit_hole: "Rabbit Holes",
  deep_dive: "Deep Dives",
  exploratory_topic: "Emergent Topics",
  channeled_being: "Channeled Beings",
  ascended_master_angel: "Masters & Angels",
  nhi_species_civilization: "NHI & Civilizations",
  person: "People",
  landmark_session: "Landmark Sessions",
};

/** Deep-link target inside the SPA for item types that have a dedicated page. */
function itemRoute(itemType: RegistryItemType, id: string): string | null {
  switch (itemType) {
    case "exploratory_topic":
      return `/explorations?topic=${encodeURIComponent(id)}`;
    case "channeled_being":
      return `/beings?tab=channeled&id=${encodeURIComponent(id)}`;
    case "ascended_master_angel":
      return `/beings?tab=masters&id=${encodeURIComponent(id)}`;
    case "nhi_species_civilization":
      return `/beings?tab=nhi&id=${encodeURIComponent(id)}`;
    case "person":
      return `/beings?tab=people&id=${encodeURIComponent(id)}`;
    case "landmark_session":
      return `/beings?tab=sessions&id=${encodeURIComponent(id)}`;
    default:
      return null;
  }
}

/** priority_or_tier is a plain S/A/B/C tier for sources but a "k:v|k:v" descriptor for newer item types. */
function isPlainTier(value: string): boolean {
  return /^[SABC]$/.test(value);
}

const SOURCE_TYPE_ORDER: SourceType[] = [
  "book",
  "book_series",
  "interview",
  "website",
  "transcript_archive",
  "declassified_doc",
  "paper",
  "podcast",
  "youtube_channel",
  "documentary",
  "forum_thread",
  "social_post",
  "lecture_series",
];

const TIER_COLORS: Record<PriorityTier, { bg: string; color: string }> = {
  S: { bg: "var(--accent-brass-soft)", color: "var(--accent-brass)" },
  A: { bg: "var(--accent-celadon-soft)", color: "var(--accent-celadon)" },
  B: { bg: "var(--accent-celestial-soft)", color: "var(--accent-celestial)" },
  C: { bg: "var(--bg-surface-elevated)", color: "var(--ink-muted)" },
};

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = Array.isArray(val) ? val.join("; ") : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T; header: string }>
): string {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(",");
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(",")
  );
  return [headerLine, ...dataLines].join("\n");
}

function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}) {
  if (totalItems === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 font-mono-code text-xs"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--bg-surface-subtle)",
        color: "var(--ink-secondary)",
      }}
    >
      <span>
        Showing{" "}
        <strong style={{ color: "var(--ink-primary)" }}>
          {start.toLocaleString()}–{end.toLocaleString()}
        </strong>{" "}
        of{" "}
        <strong style={{ color: "var(--accent-brass)" }}>
          {totalItems.toLocaleString()}
        </strong>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(1)}
          className="rounded border px-2 py-1 text-[11px] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          First
        </button>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="inline-flex items-center rounded border px-2 py-1 disabled:opacity-40 cursor-pointer disabled:cursor-default"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="px-2 text-[11px]" style={{ color: "var(--ink-primary)" }}>
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="inline-flex items-center rounded border px-2 py-1 disabled:opacity-40 cursor-pointer disabled:cursor-default"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className="rounded border px-2 py-1 text-[11px] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          Last
        </button>
      </div>
    </div>
  );
}

export function RegistryPage() {
  const {
    dataBaseUrl,
    summary,
    registryTopics,
    registryItems,
    registrySources,
    loadRegistryTopics,
    loadRegistryItems,
    loadRegistrySources,
    openSource,
    openEntity,
  } = useData();

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: RegistryTab =
    tabParam === "items" || tabParam === "sources" ? tabParam : "topics";

  // Topics state
  const [topicLevel, setTopicLevel] = useState<RegistryTopicLevel | "all">("all");
  const [topicDomain, setTopicDomain] = useState<DomainId | "cross-domain" | "all">("all");
  const [topicQuery, setTopicQuery] = useState("");
  const [topicPage, setTopicPage] = useState(1);

  // Items state
  const [itemType, setItemType] = useState<RegistryItemType | "all">("all");
  const [itemDomain, setItemDomain] = useState<DomainId | "cross-domain" | "all">("all");
  const [itemQuery, setItemQuery] = useState("");
  const [itemPage, setItemPage] = useState(1);

  // Sources state
  const [sourceType, setSourceType] = useState<SourceType | "all">("all");
  const [sourceDomain, setSourceDomain] = useState<DomainId | "all">("all");
  const [sourceVerifiedOnly, setSourceVerifiedOnly] = useState(false);
  const [sourceQuery, setSourceQuery] = useState("");
  const [sourcePage, setSourcePage] = useState(1);

  const setActiveTab = (tab: RegistryTab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", tab);
        return next;
      },
      { replace: true }
    );
  };

  // Lazy load active tab bundle
  useEffect(() => {
    if (activeTab === "topics") void loadRegistryTopics();
    else if (activeTab === "items") void loadRegistryItems();
    else void loadRegistrySources();
  }, [activeTab, loadRegistryTopics, loadRegistryItems, loadRegistrySources]);

  // Reset pagination on filter changes
  useEffect(() => {
    setTopicPage(1);
  }, [topicLevel, topicDomain, topicQuery]);

  useEffect(() => {
    setItemPage(1);
  }, [itemType, itemDomain, itemQuery]);

  useEffect(() => {
    setSourcePage(1);
  }, [sourceType, sourceDomain, sourceVerifiedOnly, sourceQuery]);

  const filteredTopics = useMemo(() => {
    if (!registryTopics) return [];
    const q = topicQuery.trim().toLowerCase();
    return registryTopics.topics.filter((t) => {
      if (topicLevel !== "all" && t.topic_level !== topicLevel) return false;
      if (topicDomain !== "all" && t.domain_id !== topicDomain) return false;
      if (q) {
        const match =
          t.title.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [registryTopics, topicLevel, topicDomain, topicQuery]);

  const filteredItems = useMemo(() => {
    if (!registryItems) return [];
    const q = itemQuery.trim().toLowerCase();
    return registryItems.items.filter((it) => {
      if (itemType !== "all" && it.item_type !== itemType) return false;
      if (itemDomain !== "all" && it.domain_id !== itemDomain) return false;
      if (q) {
        const match =
          it.title.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q) ||
          it.summary_excerpt.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [registryItems, itemType, itemDomain, itemQuery]);

  const filteredSources = useMemo(() => {
    if (!registrySources) return [];
    const q = sourceQuery.trim().toLowerCase();
    return registrySources.sources.filter((s) => {
      if (sourceType !== "all" && s.type !== sourceType) return false;
      if (sourceDomain !== "all" && s.domain_id !== sourceDomain) return false;
      if (sourceVerifiedOnly && !s.url_verified) return false;
      if (q) {
        const match =
          s.title.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.authors_or_channels.some((a) => a.toLowerCase().includes(q)) ||
          s.level2_subject_id.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [registrySources, sourceType, sourceDomain, sourceVerifiedOnly, sourceQuery]);

  const totalTopicsCount =
    registryTopics?.stats.total_topics ?? summary?.counts.registry_topics ?? 425;
  const totalItemsCount =
    registryItems?.stats.total_items ?? summary?.counts.registry_items ?? 3274;
  const totalSourcesCount =
    registrySources?.stats.total_canonical_sources ??
    summary?.counts.registry_sources ??
    summary?.counts.sources ??
    1538;

  const activeExportCount =
    activeTab === "topics"
      ? filteredTopics.length
      : activeTab === "items"
        ? filteredItems.length
        : filteredSources.length;

  const isRemoteBackend = /^https?:\/\//i.test(dataBaseUrl);

  const handleExportJson = () => {
    if (activeTab === "topics" && registryTopics) {
      triggerDownload(
        `observatory-registry-topics-${filteredTopics.length}.json`,
        JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            source_backend: dataBaseUrl,
            count: filteredTopics.length,
            topics: filteredTopics,
          },
          null,
          2
        ),
        "application/json;charset=utf-8"
      );
    } else if (activeTab === "items" && registryItems) {
      triggerDownload(
        `observatory-registry-items-${filteredItems.length}.json`,
        JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            source_backend: dataBaseUrl,
            count: filteredItems.length,
            items: filteredItems,
          },
          null,
          2
        ),
        "application/json;charset=utf-8"
      );
    } else if (activeTab === "sources" && registrySources) {
      triggerDownload(
        `observatory-registry-sources-${filteredSources.length}.json`,
        JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            source_backend: dataBaseUrl,
            count: filteredSources.length,
            sources: filteredSources,
          },
          null,
          2
        ),
        "application/json;charset=utf-8"
      );
    }
  };

  const handleExportCsv = () => {
    if (activeTab === "topics" && registryTopics) {
      const csv = toCsv(
        filteredTopics as unknown as Record<string, unknown>[],
        [
          { key: "id", header: "id" },
          { key: "topic_level", header: "topic_level" },
          { key: "domain_id", header: "domain_id" },
          { key: "title", header: "title" },
          { key: "item_count", header: "item_count" },
          { key: "parent_id", header: "parent_id" },
          { key: "tags", header: "tags" },
          { key: "description", header: "description" },
        ]
      );
      triggerDownload(
        `observatory-registry-topics-${filteredTopics.length}.csv`,
        csv,
        "text/csv;charset=utf-8"
      );
    } else if (activeTab === "items" && registryItems) {
      const csv = toCsv(
        filteredItems as unknown as Record<string, unknown>[],
        [
          { key: "id", header: "id" },
          { key: "item_type", header: "item_type" },
          { key: "domain_id", header: "domain_id" },
          { key: "title", header: "title" },
          { key: "category", header: "category" },
          { key: "priority_or_tier", header: "priority_or_tier" },
          { key: "url", header: "url" },
          { key: "summary_excerpt", header: "summary_excerpt" },
        ]
      );
      triggerDownload(
        `observatory-registry-items-${filteredItems.length}.csv`,
        csv,
        "text/csv;charset=utf-8"
      );
    } else if (activeTab === "sources" && registrySources) {
      const csv = toCsv(
        filteredSources as unknown as Record<string, unknown>[],
        [
          { key: "id", header: "id" },
          { key: "priority_tier", header: "priority_tier" },
          { key: "domain_id", header: "domain_id" },
          { key: "level2_subject_id", header: "level2_subject_id" },
          { key: "type", header: "type" },
          { key: "epistemic_category", header: "epistemic_category" },
          { key: "title", header: "title" },
          { key: "authors_or_channels", header: "authors_or_channels" },
          { key: "year_or_span", header: "year_or_span" },
          { key: "url", header: "url" },
          { key: "url_verified", header: "url_verified" },
        ]
      );
      triggerDownload(
        `observatory-registry-sources-${filteredSources.length}.csv`,
        csv,
        "text/csv;charset=utf-8"
      );
    }
  };

  const topicTotalPages = Math.max(1, Math.ceil(filteredTopics.length / PAGE_SIZE));
  const pagedTopics = filteredTopics.slice(
    (topicPage - 1) * PAGE_SIZE,
    topicPage * PAGE_SIZE
  );

  const itemTotalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const pagedItems = filteredItems.slice(
    (itemPage - 1) * PAGE_SIZE,
    itemPage * PAGE_SIZE
  );

  const sourceTotalPages = Math.max(1, Math.ceil(filteredSources.length / PAGE_SIZE));
  const pagedSources = filteredSources.slice(
    (sourcePage - 1) * PAGE_SIZE,
    sourcePage * PAGE_SIZE
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-6 animate-fade-rise">
      {/* Page Header */}
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="space-y-1.5">
          <div
            className="font-mono-code text-[11px] uppercase tracking-[0.16em]"
            style={{ color: "var(--accent-brass)" }}
          >
            Canonical Data Index · 15 Macro-Domains · Open Export API
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Master Registry
          </h1>
          <p className="text-sm max-w-2xl" style={{ color: "var(--ink-secondary)" }}>
            Inspect, facet, and export every topic, indexed record, and canonical source
            across all 12 research domains. Click any source or entity row to open its
            full archival dossier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={activeExportCount === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors hover:brightness-110 disabled:opacity-40"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--accent-brass-soft)",
              color: "var(--accent-brass)",
            }}
          >
            <FileJson className="h-3.5 w-3.5" />
            Export JSON ({activeExportCount.toLocaleString()})
          </button>
          <button
            type="button"
            disabled={activeExportCount === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors hover:brightness-110 disabled:opacity-40"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--ink-primary)",
            }}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" style={{ color: "var(--accent-celadon)" }} />
            Export CSV ({activeExportCount.toLocaleString()})
          </button>
        </div>
      </div>

      {/* Decoupled Data Backend Banner */}
      <div
        className="archive-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{
          backgroundColor: "var(--bg-surface-subtle)",
        }}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="rounded-lg border p-2.5 shrink-0"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--accent-brass-soft)",
              color: "var(--accent-brass)",
            }}
          >
            <Database className="h-4 w-4" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-code text-[11px] uppercase tracking-[0.14em] font-semibold"
                style={{ color: "var(--ink-primary)" }}
              >
                Decoupled Data Backend
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-code text-[10px]"
                style={{
                  borderColor: isRemoteBackend
                    ? "var(--accent-celadon)"
                    : "var(--border-hairline)",
                  backgroundColor: isRemoteBackend
                    ? "var(--accent-celadon-soft)"
                    : "var(--bg-surface)",
                  color: isRemoteBackend ? "var(--accent-celadon)" : "var(--ink-secondary)",
                }}
              >
                {isRemoteBackend ? (
                  <Globe className="h-3 w-3" />
                ) : (
                  <HardDrive className="h-3 w-3" />
                )}
                {isRemoteBackend ? "Remote API (VITE_DATA_BASE_URL)" : "Local Static Bundle"}
              </span>
            </div>
            <div
              className="font-mono-code text-xs truncate"
              style={{ color: "var(--ink-secondary)" }}
              title={dataBaseUrl}
            >
              Endpoint: <span style={{ color: "var(--accent-brass)" }}>{dataBaseUrl}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-5 shrink-0 font-mono-code">
          <div>
            <div className="text-lg font-semibold tabular-nums" style={{ color: "var(--accent-brass)" }}>
              {totalTopicsCount.toLocaleString()}
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
              Topics
            </div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums" style={{ color: "var(--accent-celestial)" }}>
              {totalItemsCount.toLocaleString()}
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
              Indexed Items
            </div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums" style={{ color: "var(--accent-celadon)" }}>
              {totalSourcesCount.toLocaleString()}
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
              Sources
            </div>
          </div>
        </div>
      </div>

      {/* 3 Primary Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 border-b pb-3"
        style={{ borderColor: "var(--border-hairline)" }}
        role="tablist"
        aria-label="Master Registry sections"
      >
        {(
          [
            { id: "topics", label: "All Topics", count: totalTopicsCount },
            { id: "items", label: "All Items", count: totalItemsCount },
            { id: "sources", label: "All Sources", count: totalSourcesCount },
          ] as const
        ).map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium cursor-pointer transition-colors"
              style={{
                borderColor: active ? "var(--accent-brass)" : "var(--border-hairline)",
                backgroundColor: active ? "var(--accent-brass-soft)" : "var(--bg-surface)",
                color: active ? "var(--accent-brass)" : "var(--ink-secondary)",
              }}
            >
              <span>{t.label}</span>
              <span
                className="rounded px-1.5 py-0.5 font-mono-code text-[11px]"
                style={{
                  backgroundColor: active
                    ? "color-mix(in srgb, var(--accent-brass) 20%, transparent)"
                    : "var(--bg-surface-subtle)",
                  color: active ? "var(--accent-brass)" : "var(--ink-muted)",
                }}
              >
                {t.count.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: ALL TOPICS ─────────────────────────────────────────────── */}
      {activeTab === "topics" && (
        <div className="space-y-5">
          {!registryTopics ? (
            <LoadingState label="Loading 425 canonical taxonomy topics…" />
          ) : (
            <>
              {/* Level Breakdown Bar + Clickable Level Pills */}
              <div className="archive-card p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="font-mono-code text-[10px] uppercase tracking-[0.16em]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Taxonomy Level Breakdown ({registryTopics.stats.total_topics} Topics)
                  </span>
                  {topicLevel !== "all" && (
                    <button
                      type="button"
                      onClick={() => setTopicLevel("all")}
                      className="font-mono-code text-[10px] uppercase tracking-wider cursor-pointer hover:underline"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      Show all levels
                    </button>
                  )}
                </div>

                {/* Stacked Bar */}
                <div
                  className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5"
                  style={{ backgroundColor: "var(--bg-surface-elevated)" }}
                >
                  {TOPIC_LEVEL_ORDER.map((lvl) => {
                    const count = registryTopics.stats.by_topic_level[lvl] || 0;
                    const pct = (count / Math.max(1, registryTopics.stats.total_topics)) * 100;
                    const active = topicLevel === "all" || topicLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        title={`${TOPIC_LEVEL_META[lvl].label}: ${count}`}
                        onClick={() => setTopicLevel(topicLevel === lvl ? "all" : lvl)}
                        className="h-full cursor-pointer transition-opacity"
                        style={{
                          width: `${Math.max(1.5, pct)}%`,
                          backgroundColor: TOPIC_LEVEL_META[lvl].color,
                          opacity: active ? 1 : 0.25,
                        }}
                      />
                    );
                  })}
                </div>

                {/* Clickable Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_LEVEL_ORDER.map((lvl) => {
                    const count = registryTopics.stats.by_topic_level[lvl] || 0;
                    const meta = TOPIC_LEVEL_META[lvl];
                    const active = topicLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setTopicLevel(active ? "all" : lvl)}
                        className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer transition-colors"
                        style={{
                          borderColor: active ? meta.color : "var(--border-hairline)",
                          backgroundColor: active
                            ? `color-mix(in srgb, ${meta.color} 16%, transparent)`
                            : "var(--bg-surface-subtle)",
                          color: active ? meta.color : "var(--ink-secondary)",
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>{meta.label}</span>
                        <span className="font-mono-code text-[10px] opacity-80">{count}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Domain Filter */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 pt-1">
                  <div className="md:col-span-6 relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                      style={{ color: "var(--ink-muted)" }}
                    />
                    <input
                      type="text"
                      value={topicQuery}
                      onChange={(e) => setTopicQuery(e.target.value)}
                      placeholder="Search topic title, ID, description, or tag…"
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
                      aria-label="Filter topics by domain"
                      value={topicDomain}
                      onChange={(e) =>
                        setTopicDomain(e.target.value as DomainId | "cross-domain" | "all")
                      }
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      <option value="all">All 12 Domains + Cross-Domain</option>
                      {ALL_DOMAIN_IDS.map((d) => (
                        <option key={d} value={d}>
                          {DOMAIN_SHORT_LABELS[d]} ({registryTopics.stats.by_domain[d] || 0})
                        </option>
                      ))}
                      <option value="cross-domain">
                        Cross-Domain ({registryTopics.stats.by_domain["cross-domain"] || 0})
                      </option>
                    </select>
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2">
                    <select
                      aria-label="Filter topics by level"
                      value={topicLevel}
                      onChange={(e) =>
                        setTopicLevel(e.target.value as RegistryTopicLevel | "all")
                      }
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      <option value="all">All Levels ({TOPIC_LEVEL_ORDER.length})</option>
                      {TOPIC_LEVEL_ORDER.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {TOPIC_LEVEL_META[lvl].label} (
                          {registryTopics.stats.by_topic_level[lvl] || 0})
                        </option>
                      ))}
                    </select>
                    {(topicLevel !== "all" || topicDomain !== "all" || topicQuery.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setTopicLevel("all");
                          setTopicDomain("all");
                          setTopicQuery("");
                        }}
                        aria-label="Reset topic filters"
                        className="rounded-lg border p-2 cursor-pointer shrink-0"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Topics Table */}
              <div className="archive-card overflow-hidden">
                <div className="overflow-x-auto">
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
                        <th className="px-4 py-3 whitespace-nowrap">Level</th>
                        <th className="px-4 py-3">Topic &amp; Description</th>
                        <th className="px-4 py-3 whitespace-nowrap">Domain</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Items</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedTopics.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-12 text-center text-sm"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            No topics match your current filter.
                          </td>
                        </tr>
                      ) : (
                        pagedTopics.map((t) => {
                          const meta = TOPIC_LEVEL_META[t.topic_level];
                          return (
                            <tr
                              key={`${t.topic_level}-${t.id}`}
                              className="border-b transition-colors hover:bg-white/[0.02]"
                              style={{ borderColor: "var(--border-subtle)" }}
                            >
                              <td className="px-4 py-3 whitespace-nowrap align-top">
                                <span
                                  className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono-code text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: `color-mix(in srgb, ${meta.color} 15%, transparent)`,
                                    color: meta.color,
                                  }}
                                >
                                  {meta.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 max-w-xl align-top">
                                <div
                                  className="font-medium text-sm"
                                  style={{ color: "var(--ink-primary)" }}
                                >
                                  {t.title}
                                </div>
                                <div
                                  className="font-mono-code text-[10px] mt-0.5"
                                  style={{ color: "var(--ink-muted)" }}
                                >
                                  {t.id}
                                  {t.parent_id ? ` · parent: ${t.parent_id}` : ""}
                                </div>
                                {t.description && (
                                  <p
                                    className="mt-1 leading-relaxed line-clamp-2"
                                    style={{ color: "var(--ink-secondary)" }}
                                  >
                                    {t.description}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap align-top">
                                <DomainPill domainId={t.domain_id} />
                              </td>
                              <td
                                className="px-4 py-3 text-right font-mono-code font-semibold whitespace-nowrap align-top"
                                style={{ color: "var(--ink-primary)" }}
                              >
                                {t.item_count}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={topicPage}
                  totalPages={topicTotalPages}
                  totalItems={filteredTopics.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setTopicPage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* ── TAB 2: ALL ITEMS ──────────────────────────────────────────────── */}
      {activeTab === "items" && (
        <div className="space-y-5">
          {!registryItems ? (
            <LoadingState label="Loading 3,274 indexed observatory items…" />
          ) : (
            <>
              <div className="archive-card p-4 sm:p-5 space-y-4">
                {/* 11 Item Type Pills */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="font-mono-code text-[10px] uppercase tracking-[0.16em]"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      Filter by Record Type (11 Types ·{" "}
                      {registryItems.stats.total_items.toLocaleString()} Total)
                    </span>
                    {itemType !== "all" && (
                      <button
                        type="button"
                        onClick={() => setItemType("all")}
                        className="font-mono-code text-[10px] uppercase tracking-wider cursor-pointer hover:underline"
                        style={{ color: "var(--accent-brass)" }}
                      >
                        Show all types
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ITEM_TYPE_ORDER.map((typeKey) => {
                      const count = registryItems.stats.by_item_type[typeKey] || 0;
                      const active = itemType === typeKey;
                      return (
                        <button
                          key={typeKey}
                          type="button"
                          onClick={() => setItemType(active ? "all" : typeKey)}
                          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer transition-colors"
                          style={{
                            borderColor: active
                              ? "var(--accent-brass)"
                              : "var(--border-hairline)",
                            backgroundColor: active
                              ? "var(--accent-brass-soft)"
                              : "var(--bg-surface-subtle)",
                            color: active ? "var(--accent-brass)" : "var(--ink-secondary)",
                          }}
                        >
                          <span>{ITEM_TYPE_LABELS[typeKey]}</span>
                          <span className="font-mono-code text-[10px] opacity-80">
                            {count.toLocaleString()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Search & Domain Select */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  <div className="md:col-span-6 relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                      style={{ color: "var(--ink-muted)" }}
                    />
                    <input
                      type="text"
                      value={itemQuery}
                      onChange={(e) => setItemQuery(e.target.value)}
                      placeholder="Search any of 3,274 items by title, ID, category, or excerpt…"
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
                      aria-label="Filter items by domain"
                      value={itemDomain}
                      onChange={(e) =>
                        setItemDomain(e.target.value as DomainId | "cross-domain" | "all")
                      }
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      <option value="all">All 12 Domains + Cross-Domain</option>
                      {ALL_DOMAIN_IDS.map((d) => (
                        <option key={d} value={d}>
                          {DOMAIN_SHORT_LABELS[d]} ({registryItems.stats.by_domain[d] || 0})
                        </option>
                      ))}
                      <option value="cross-domain">
                        Cross-Domain ({registryItems.stats.by_domain["cross-domain"] || 0})
                      </option>
                    </select>
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2">
                    <select
                      aria-label="Filter items by type"
                      value={itemType}
                      onChange={(e) =>
                        setItemType(e.target.value as RegistryItemType | "all")
                      }
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      <option value="all">All 11 Record Types</option>
                      {ITEM_TYPE_ORDER.map((typeKey) => (
                        <option key={typeKey} value={typeKey}>
                          {ITEM_TYPE_LABELS[typeKey]} (
                          {registryItems.stats.by_item_type[typeKey] || 0})
                        </option>
                      ))}
                    </select>
                    {(itemType !== "all" || itemDomain !== "all" || itemQuery.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setItemType("all");
                          setItemDomain("all");
                          setItemQuery("");
                        }}
                        aria-label="Reset item filters"
                        className="rounded-lg border p-2 cursor-pointer shrink-0"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="archive-card overflow-hidden">
                <div className="overflow-x-auto">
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
                        <th className="px-4 py-3 whitespace-nowrap">Type</th>
                        <th className="px-4 py-3">Title &amp; Summary</th>
                        <th className="px-4 py-3 whitespace-nowrap">Domain</th>
                        <th className="px-4 py-3 whitespace-nowrap">Category / Tier</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedItems.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-12 text-center text-sm"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            No registry items match your filter.
                          </td>
                        </tr>
                      ) : (
                        pagedItems.map((it) => {
                          const canOpenSource = it.item_type === "source";
                          const canOpenEntity = it.item_type === "entity";
                          const route = itemRoute(it.item_type, it.id);
                          const interactive = canOpenSource || canOpenEntity || route !== null;
                          return (
                            <tr
                              key={`${it.item_type}-${it.id}`}
                              onClick={
                                canOpenSource
                                  ? () => openSource(it.id)
                                  : canOpenEntity
                                    ? () => openEntity(it.id)
                                    : route
                                      ? () => navigate(route)
                                      : undefined
                              }
                              className={`border-b transition-colors ${
                                interactive ? "cursor-pointer hover:bg-white/[0.03]" : ""
                              }`}
                              style={{ borderColor: "var(--border-subtle)" }}
                            >
                              <td className="px-4 py-3 whitespace-nowrap align-top">
                                <span
                                  className="rounded border px-2 py-0.5 font-mono-code text-[10px]"
                                  style={{
                                    borderColor: "var(--border-hairline)",
                                    backgroundColor: "var(--bg-surface-subtle)",
                                    color: canOpenSource
                                      ? "var(--accent-brass)"
                                      : canOpenEntity || route
                                        ? "var(--accent-celestial)"
                                        : "var(--ink-secondary)",
                                  }}
                                >
                                  {it.item_type.replace(/_/g, " ")}
                                </span>
                              </td>
                              <td className="px-4 py-3 max-w-xl align-top">
                                <div
                                  className="font-medium text-sm"
                                  style={{ color: "var(--ink-primary)" }}
                                >
                                  {it.title}
                                </div>
                                <div
                                  className="font-mono-code text-[10px] mt-0.5"
                                  style={{ color: "var(--ink-muted)" }}
                                >
                                  {it.id}
                                </div>
                                {it.summary_excerpt && (
                                  <p
                                    className="mt-1 leading-relaxed line-clamp-2"
                                    style={{ color: "var(--ink-secondary)" }}
                                  >
                                    {it.summary_excerpt}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap align-top">
                                <DomainPill domainId={it.domain_id} />
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap align-top">
                                <div style={{ color: "var(--ink-secondary)" }}>
                                  {it.category || "—"}
                                </div>
                                {it.priority_or_tier && (
                                  <div
                                    className="font-mono-code text-[10px] mt-0.5"
                                    style={{ color: "var(--accent-brass)" }}
                                  >
                                    {isPlainTier(it.priority_or_tier)
                                      ? `Tier ${it.priority_or_tier}`
                                      : it.priority_or_tier.replace(/\|/g, " · ").replace(/:/g, " ")}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap align-top">
                                <div className="inline-flex items-center gap-2">
                                  {interactive && (
                                    <span
                                      className="font-mono-code text-[10px]"
                                      style={{ color: "var(--accent-brass)" }}
                                    >
                                      {canOpenSource ? "Inspect →" : route ? "Open page →" : "Dossier →"}
                                    </span>
                                  )}
                                  {it.url && (
                                    <a
                                      href={it.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center hover:underline"
                                      style={{ color: "var(--accent-celadon)" }}
                                      aria-label={`Open external link for ${it.title}`}
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={itemPage}
                  totalPages={itemTotalPages}
                  totalItems={filteredItems.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setItemPage}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* ── TAB 3: ALL SOURCES ────────────────────────────────────────────── */}
      {activeTab === "sources" && (
        <div className="space-y-5">
          {!registrySources ? (
            <LoadingState label="Loading 1,538 canonical registry sources…" />
          ) : (
            <>
              <div className="archive-card p-4 sm:p-5 space-y-4">
                {/* 13 Source Type Breakdown Pills */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="font-mono-code text-[10px] uppercase tracking-[0.16em]"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      All 13 Source Formats ·{" "}
                      {registrySources.stats.url_verified.verified_count} Verified URLs (
                      {registrySources.stats.url_verified.verified_rate_pct}%)
                    </span>
                    {sourceType !== "all" && (
                      <button
                        type="button"
                        onClick={() => setSourceType("all")}
                        className="font-mono-code text-[10px] uppercase tracking-wider cursor-pointer hover:underline"
                        style={{ color: "var(--accent-brass)" }}
                      >
                        Show all 13 formats
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SOURCE_TYPE_ORDER.map((st) => {
                      const count = registrySources.stats.by_type[st] || 0;
                      const active = sourceType === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setSourceType(active ? "all" : st)}
                          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer transition-colors"
                          style={{
                            borderColor: active
                              ? "var(--accent-brass)"
                              : "var(--border-hairline)",
                            backgroundColor: active
                              ? "var(--accent-brass-soft)"
                              : "var(--bg-surface-subtle)",
                            color: active ? "var(--accent-brass)" : "var(--ink-secondary)",
                          }}
                        >
                          <span>{SOURCE_TYPE_LABELS[st]}</span>
                          <span className="font-mono-code text-[10px] opacity-80">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Search, Domain Select & Verified Toggle */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  <div className="md:col-span-5 relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                      style={{ color: "var(--ink-muted)" }}
                    />
                    <input
                      type="text"
                      value={sourceQuery}
                      onChange={(e) => setSourceQuery(e.target.value)}
                      placeholder="Search title, author, subject, or src-* ID…"
                      className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    />
                  </div>
                  <div className="md:col-span-4">
                    <select
                      aria-label="Filter registry sources by domain"
                      value={sourceDomain}
                      onChange={(e) =>
                        setSourceDomain(e.target.value as DomainId | "all")
                      }
                      className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-surface-subtle)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      <option value="all">All 15 Macro-Domains</option>
                      {ALL_DOMAIN_IDS.map((d) => (
                        <option key={d} value={d}>
                          {DOMAIN_SHORT_LABELS[d]} ({registrySources.stats.by_domain[d] || 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSourceVerifiedOnly((v) => !v)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                      style={{
                        borderColor: sourceVerifiedOnly
                          ? "var(--accent-celadon)"
                          : "var(--border-hairline)",
                        backgroundColor: sourceVerifiedOnly
                          ? "var(--accent-celadon-soft)"
                          : "var(--bg-surface-subtle)",
                        color: sourceVerifiedOnly
                          ? "var(--accent-celadon)"
                          : "var(--ink-secondary)",
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      Verified URLs
                    </button>
                    {(sourceType !== "all" ||
                      sourceDomain !== "all" ||
                      sourceVerifiedOnly ||
                      sourceQuery.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSourceType("all");
                          setSourceDomain("all");
                          setSourceVerifiedOnly(false);
                          setSourceQuery("");
                        }}
                        aria-label="Reset source filters"
                        className="rounded-lg border p-2 cursor-pointer shrink-0"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Sources Table */}
              <div className="archive-card overflow-hidden">
                <div className="overflow-x-auto">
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
                        <th className="px-4 py-3 whitespace-nowrap">Tier</th>
                        <th className="px-4 py-3">Title &amp; Authors</th>
                        <th className="px-4 py-3 whitespace-nowrap">Format</th>
                        <th className="px-4 py-3 whitespace-nowrap">Domain</th>
                        <th className="px-4 py-3 whitespace-nowrap">Epistemic</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">URL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedSources.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-12 text-center text-sm"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            No sources match your current filter.
                          </td>
                        </tr>
                      ) : (
                        pagedSources.map((src) => (
                          <tr
                            key={src.id}
                            onClick={() => openSource(src.id)}
                            className="border-b cursor-pointer transition-colors hover:bg-white/[0.03]"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <td className="px-4 py-3 whitespace-nowrap">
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
                              <div
                                className="font-medium text-sm"
                                style={{ color: "var(--ink-primary)" }}
                              >
                                {src.title}
                              </div>
                              <div
                                className="truncate mt-0.5"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                {src.authors_or_channels.join(", ")}
                                {src.year_or_span ? ` · ${src.year_or_span}` : ""}
                              </div>
                            </td>
                            <td
                              className="px-4 py-3 font-mono-code whitespace-nowrap"
                              style={{ color: "var(--ink-secondary)" }}
                            >
                              {SOURCE_TYPE_LABELS[src.type as SourceType] ||
                                src.type.replace(/_/g, " ")}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <DomainPill domainId={src.domain_id} />
                            </td>
                            <td
                              className="px-4 py-3 whitespace-nowrap"
                              style={{ color: "var(--ink-secondary)" }}
                            >
                              {EPISTEMIC_LABELS[src.epistemic_category]}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              {src.url ? (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 hover:underline"
                                  style={{
                                    color: src.url_verified
                                      ? "var(--accent-celadon)"
                                      : "var(--ink-muted)",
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
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={sourcePage}
                  totalPages={sourceTotalPages}
                  totalItems={filteredSources.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setSourcePage}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
