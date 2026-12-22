import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Columns3,
  Layers,
  List,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { LoadingState } from "../../components/LoadingState";
import { DomainPill } from "../../components/DomainPill";
import { CitationChip } from "../../components/CitationChip";
import {
  DOMAIN_ACCENTS,
  DOMAIN_SHORT_LABELS,
  type CosmologyLayer,
  type CosmologyModel,
  type DomainId,
} from "../../types/data";
import { LayerDetailDrawer } from "./LayerDetailDrawer";

type ViewMode = "matrix" | "directory";

const DEFAULT_PINNED_IDS = [
  "cosmo-ch-ra-densities",
  "cosmo-rv-monroe-focus-levels",
  "cosmo-es-theosophical-seven-planes-races",
  "cosmo-am-vedic-lokas-yugas",
  "cosmo-am-gnostic-pleroma-archons",
];

const MATRIX_PRESETS: Array<{ label: string; ids: string[] }> = [
  { label: "Classic 5", ids: DEFAULT_PINNED_IDS },
  {
    label: "Channeled & RV",
    ids: [
      "cosmo-ch-ra-densities",
      "cosmo-ch-seth-frameworks",
      "cosmo-ch-urantia-universe",
      "cosmo-rv-monroe-focus-levels",
      "cosmo-rv-gateway-holographic",
    ],
  },
  {
    label: "Afterlife & Esoteric",
    ids: [
      "cosmo-nd-bardo-thodol",
      "cosmo-nd-egyptian-duat",
      "cosmo-nd-newton-lbl",
      "cosmo-es-gurdjieff-ray-of-creation",
      "cosmo-es-bentov-oscillating-torus",
    ],
  },
  {
    label: "Modern & UAP",
    ids: [
      "cosmo-ufo-vallee-control-system",
      "cosmo-ufo-grusch-holographic-nhi",
      "cosmo-ml-simulation-idealism",
      "cosmo-ml-hoffman-conscious-realism",
      "cosmo-ml-prison-planet-vs-school",
    ],
  },
];

const STRATUM_COLORS = [
  "#D4AF6A", // 0 source absolute
  "#C9A45C", // 1 archetypal unity
  "#A78BFA", // 2 causal oversoul
  "#7E93C9", // 3 astral time-space
  "#5FA8A3", // 4 etheric interface
  "#6BB89F", // 5 physical spacetime
  "#C96A5B", // 6 subterranean/contested
  "#9BA3B4", // 7 synthesis meta
];

const ALL_DOMAINS: DomainId[] = [
  "01-channeling",
  "02-remote-viewing",
  "03-ufo-crashes",
  "04-contact-abduction",
  "05-ancient-myth",
  "06-esotericism",
  "07-afterlife-nde",
  "08-modern-lore",
  "09-interviews-social",
  "10-psychedelics-shamanism",
  "11-megaliths-anomalies",
  "12-consciousness-physics",
  "13-mysticism-astral-energy",
  "14-alchemy-sound-healing",
  "15-cycles-memory-nonlocal",
];

export function CosmologyPage() {
  const { cosmology, loadCosmology, loadCatalog } = useData();
  const [viewMode, setViewMode] = useState<ViewMode>("matrix");
  const [pinnedIds, setPinnedIds] = useState<string[]>(DEFAULT_PINNED_IDS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [dirDomain, setDirDomain] = useState<DomainId | "all">("all");
  const [dirSearch, setDirSearch] = useState("");
  const [hoveredComparable, setHoveredComparable] = useState<string[]>([]);

  const [inspected, setInspected] = useState<{
    model: CosmologyModel;
    layer: CosmologyLayer;
  } | null>(null);

  useEffect(() => {
    void loadCosmology();
    void loadCatalog();
  }, [loadCosmology, loadCatalog]);

  const modelById = useMemo(() => {
    const map = new Map<string, CosmologyModel>();
    if (cosmology) {
      for (const m of cosmology.models) map.set(m.id, m);
    }
    return map;
  }, [cosmology]);

  const pinnedModels = useMemo(
    () =>
      pinnedIds
        .map((id) => modelById.get(id))
        .filter((m): m is CosmologyModel => Boolean(m)),
    [pinnedIds, modelById]
  );

  const filteredDirectoryModels = useMemo(() => {
    if (!cosmology) return [];
    const q = dirSearch.trim().toLowerCase();
    return cosmology.models.filter((m) => {
      if (dirDomain !== "all" && m.domain_id !== dirDomain) return false;
      if (q) {
        const hay = [
          m.tradition_name,
          m.spacetime_framework,
          ...m.layers.map((l) => `${l.name} ${l.description}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cosmology, dirDomain, dirSearch]);

  const pickerModels = useMemo(() => {
    if (!cosmology) return [];
    const q = pickerSearch.trim().toLowerCase();
    return cosmology.models.filter((m) => {
      if (!q) return true;
      return (
        m.tradition_name.toLowerCase().includes(q) ||
        DOMAIN_SHORT_LABELS[m.domain_id].toLowerCase().includes(q)
      );
    });
  }, [cosmology, pickerSearch]);

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (!cosmology) {
    return <LoadingState label="Loading 31 cosmology models across 8 ontological strata…" />;
  }

  return (
    <div className="mx-auto max-w-[1520px] px-4 sm:px-6 py-10 space-y-7">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <div
            className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest"
            style={{ color: "var(--accent-brass)" }}
          >
            <Layers className="h-3.5 w-3.5" />
            Comparative Cosmology &amp; Dimensions Atlas
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
            {cosmology.stats.total_models} Cosmology Models · {cosmology.stats.total_strata} Unified Strata
          </h1>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
            Aligning{" "}
            <strong className="font-mono-code tabular-nums" style={{ color: "var(--ink-primary)" }}>
              {cosmology.stats.total_layers}
            </strong>{" "}
            ontological layers—from densities, Focus Levels, and Sephirot to Lokas, Pleroma, and simulation frameworks—onto one comparative axis.
          </p>
        </div>

        {/* View Toggle */}
        <div
          className="inline-flex self-start lg:self-auto rounded-lg border p-1"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode("matrix")}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor:
                viewMode === "matrix" ? "var(--accent-brass-soft)" : "transparent",
              color:
                viewMode === "matrix" ? "var(--accent-brass)" : "var(--ink-secondary)",
            }}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Aligned Strata Matrix
          </button>
          <button
            type="button"
            onClick={() => setViewMode("directory")}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor:
                viewMode === "directory" ? "var(--accent-brass-soft)" : "transparent",
              color:
                viewMode === "directory" ? "var(--accent-brass)" : "var(--ink-secondary)",
            }}
          >
            <List className="h-3.5 w-3.5" />
            Model Directory ({cosmology.stats.total_models})
          </button>
        </div>
      </header>

      {/* ── VIEW 1: ALIGNED STRATA MATRIX ────────────────────────────────── */}
      {viewMode === "matrix" && (
        <section className="space-y-4">
          {/* Matrix Controls Bar */}
          <div className="archive-card p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-code text-[10px] uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                Presets:
              </span>
              {MATRIX_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPinnedIds(preset.ids)}
                  className="rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors hover:border-[var(--border-strong)]"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-surface-subtle)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span
                className="font-mono-code text-[11px] tabular-nums"
                style={{ color: "var(--ink-muted)" }}
              >
                {pinnedModels.length} / {cosmology.stats.total_models} pinned
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add / Remove Traditions
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable Comparative Grid */}
          <div
            className="overflow-x-auto rounded-xl border"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <table className="w-full border-collapse min-w-[820px]">
              <thead>
                <tr
                  className="border-b"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-surface-subtle)",
                  }}
                >
                  <th
                    className="sticky left-0 z-20 w-[230px] min-w-[210px] border-r px-4 py-3.5 text-left align-bottom"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface-subtle)",
                    }}
                  >
                    <div
                      className="font-mono-code text-[10px] uppercase tracking-widest"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      Unified Stratum Axis
                    </div>
                    <div className="mt-1 text-xs font-normal" style={{ color: "var(--ink-muted)" }}>
                      8 ontological tiers
                    </div>
                  </th>

                  {pinnedModels.map((model) => (
                    <th
                      key={model.id}
                      className="min-w-[240px] max-w-[300px] border-r last:border-r-0 px-3.5 py-3.5 text-left align-top"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <DomainPill domainId={model.domain_id} />
                        {pinnedModels.length > 1 && (
                          <button
                            type="button"
                            onClick={() => togglePin(model.id)}
                            title={`Remove ${model.tradition_name}`}
                            aria-label={`Remove ${model.tradition_name}`}
                            className="rounded p-0.5 cursor-pointer hover:bg-[var(--accent-terracotta-soft)]"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="mt-2 font-display text-lg font-semibold leading-snug">
                        {model.tradition_name}
                      </div>
                      <div
                        className="mt-1 font-mono-code text-[10px]"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {model.layer_count} layers · {model.strata_covered.length}/8 strata
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {cosmology.strata.map((stratum, sIdx) => {
                  const sColor = STRATUM_COLORS[sIdx % STRATUM_COLORS.length];
                  return (
                    <tr
                      key={stratum.id}
                      className="border-b last:border-b-0 align-top"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      {/* Sticky Left Stratum Label */}
                      <td
                        className="sticky left-0 z-10 border-r px-4 py-4"
                        style={{
                          borderColor: "var(--border-hairline)",
                          borderLeft: `3px solid ${sColor}`,
                          backgroundColor: "var(--bg-surface-subtle)",
                        }}
                      >
                        <div
                          className="font-mono-code text-[10px] font-semibold uppercase tracking-wider"
                          style={{ color: sColor }}
                        >
                          {stratum.short_label}
                        </div>
                        <div className="mt-1 text-xs leading-snug font-medium">
                          {stratum.label}
                        </div>
                        <p
                          className="mt-1.5 text-[11px] leading-relaxed line-clamp-3"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {stratum.description}
                        </p>
                        <div
                          className="mt-2 font-mono-code text-[10px]"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {stratum.layer_count} layers · {stratum.model_count} models
                        </div>
                      </td>

                      {/* Model Cells */}
                      {pinnedModels.map((model) => {
                        const cellLayers = model.layers_by_stratum[stratum.id] || [];
                        return (
                          <td
                            key={`${stratum.id}-${model.id}`}
                            className="border-r last:border-r-0 p-2.5 align-top"
                            style={{ borderColor: "var(--border-hairline)" }}
                          >
                            {cellLayers.length === 0 ? (
                              <div
                                className="flex h-full min-h-[72px] items-center justify-center rounded-lg border border-dashed text-[10px] font-mono-code"
                                style={{
                                  borderColor: "var(--border-subtle)",
                                  color: "var(--ink-muted)",
                                  opacity: 0.55,
                                }}
                              >
                                —
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {cellLayers.map((layer) => {
                                  const isHighlighted =
                                    hoveredComparable.length > 0 &&
                                    hoveredComparable.some(
                                      (comp) =>
                                        layer.name
                                          .toLowerCase()
                                          .includes(comp.toLowerCase().slice(0, 12)) ||
                                        model.tradition_name
                                          .toLowerCase()
                                          .includes(comp.toLowerCase().split(" ")[0])
                                    );
                                  return (
                                    <button
                                      key={`${model.id}-${layer.layer_index}`}
                                      type="button"
                                      onClick={() => setInspected({ model, layer })}
                                      onMouseEnter={() =>
                                        setHoveredComparable(layer.comparable_to)
                                      }
                                      onMouseLeave={() => setHoveredComparable([])}
                                      className="w-full rounded-lg border p-2.5 text-left cursor-pointer transition-all hover:border-[var(--accent-brass)] hover:-translate-y-px"
                                      style={{
                                        borderColor: isHighlighted
                                          ? "var(--accent-celadon)"
                                          : "var(--border-hairline)",
                                        backgroundColor: isHighlighted
                                          ? "var(--accent-celadon-soft)"
                                          : "var(--bg-canvas)",
                                      }}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span
                                          className="font-mono-code text-[10px] font-semibold"
                                          style={{ color: sColor }}
                                        >
                                          {layer.level}
                                        </span>
                                        {layer.comparable_to.length > 0 && (
                                          <ArrowLeftRight
                                            className="h-3 w-3 shrink-0 opacity-60"
                                            style={{ color: "var(--accent-celadon)" }}
                                          />
                                        )}
                                      </div>
                                      <div className="mt-1 text-xs font-semibold leading-snug">
                                        {layer.name}
                                      </div>
                                      <p
                                        className="mt-1 text-[11px] leading-snug line-clamp-2"
                                        style={{ color: "var(--ink-secondary)" }}
                                      >
                                        {layer.description}
                                      </p>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
            Tip: Click any layer card to inspect its complete description, cross-tradition bridges, and primary sources. Hovering a layer gently highlights potential matches in adjacent columns.
          </p>
        </section>
      )}

      {/* ── VIEW 2: ALL 31 MODELS DIRECTORY ──────────────────────────────── */}
      {viewMode === "directory" && (
        <section className="space-y-5">
          {/* Directory Filter Bar */}
          <div className="archive-card p-4 space-y-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--ink-muted)" }}
              />
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder="Search all 31 cosmology models, spacetime frameworks, or layers…"
                className="w-full rounded-lg border py-2 pl-9 pr-8 text-sm outline-none focus:border-[var(--accent-brass)]"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-canvas)",
                  color: "var(--ink-primary)",
                }}
              />
              {dirSearch && (
                <button
                  type="button"
                  onClick={() => setDirSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: "var(--ink-muted)" }}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDirDomain("all")}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                style={{
                  borderColor:
                    dirDomain === "all" ? "var(--accent-brass)" : "var(--border-hairline)",
                  backgroundColor:
                    dirDomain === "all" ? "var(--accent-brass-soft)" : "transparent",
                  color:
                    dirDomain === "all" ? "var(--accent-brass)" : "var(--ink-secondary)",
                }}
              >
                All Domains ({cosmology.models.length})
              </button>
              {ALL_DOMAINS.map((d) => {
                const active = dirDomain === d;
                const dot = DOMAIN_ACCENTS[d];
                const count = cosmology.stats.models_by_domain[d] ?? 0;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDirDomain((prev) => (prev === d ? "all" : d))}
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] cursor-pointer"
                    style={{
                      borderColor: active ? dot : "var(--border-hairline)",
                      backgroundColor: active
                        ? `color-mix(in srgb, ${dot} 14%, transparent)`
                        : "transparent",
                      color: active ? "var(--ink-primary)" : "var(--ink-secondary)",
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: dot }}
                    />
                    {DOMAIN_SHORT_LABELS[d]} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Cards Grid */}
          <div className="grid gap-5 lg:grid-cols-2">
            {filteredDirectoryModels.map((model) => {
              const isPinned = pinnedIds.includes(model.id);
              return (
                <article
                  key={model.id}
                  className="archive-card p-5 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <DomainPill domainId={model.domain_id} />
                        <span
                          className="font-mono-code text-[10px]"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {model.layer_count} layers
                        </span>
                      </div>
                      <h2 className="font-display text-2xl font-semibold leading-snug">
                        {model.tradition_name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isPinned) setPinnedIds((p) => [...p, model.id]);
                        setViewMode("matrix");
                      }}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors hover:border-[var(--border-strong)]"
                      style={{
                        borderColor: isPinned
                          ? "var(--accent-celadon)"
                          : "var(--border-hairline)",
                        backgroundColor: isPinned
                          ? "var(--accent-celadon-soft)"
                          : "var(--bg-surface-subtle)",
                        color: isPinned
                          ? "var(--accent-celadon)"
                          : "var(--ink-secondary)",
                      }}
                    >
                      {isPinned ? (
                        <>
                          <Check className="h-3 w-3" /> In Matrix
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" /> Compare
                        </>
                      )}
                    </button>
                  </div>

                  {/* Mini 8-Strata Coverage Ribbon */}
                  <div className="space-y-1">
                    <div className="grid grid-cols-8 gap-1">
                      {cosmology.strata.map((st, idx) => {
                        const covered = model.strata_covered.includes(st.id);
                        return (
                          <div
                            key={st.id}
                            title={`${st.short_label}: ${covered ? "Present" : "Not mapped"}`}
                            className="h-1.5 rounded-full"
                            style={{
                              backgroundColor: covered
                                ? STRATUM_COLORS[idx % STRATUM_COLORS.length]
                                : "var(--border-subtle)",
                            }}
                          />
                        );
                      })}
                    </div>
                    <div
                      className="font-mono-code text-[9px] flex justify-between"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      <span>0. Source</span>
                      <span>{model.strata_covered.length}/8 strata spanned</span>
                      <span>7. Meta</span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                    {model.spacetime_framework}
                  </p>

                  {/* Layer stack */}
                  <div className="space-y-1.5">
                    {model.layers.map((layer) => (
                      <button
                        key={`${model.id}-${layer.layer_index}`}
                        type="button"
                        onClick={() => setInspected({ model, layer })}
                        className="w-full rounded-lg border px-3 py-2 text-left cursor-pointer transition-colors hover:border-[var(--accent-brass)]"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface-subtle)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium truncate">
                            <span
                              className="font-mono-code text-[10px] mr-2"
                              style={{ color: "var(--accent-brass)" }}
                            >
                              {layer.level}
                            </span>
                            {layer.name}
                          </span>
                          {layer.comparable_to.length > 0 && (
                            <span
                              className="font-mono-code text-[9px] shrink-0"
                              style={{ color: "var(--accent-celadon)" }}
                            >
                              {layer.comparable_to.length} links
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  {model.source_ids.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                      {model.source_ids.map((sid) => (
                        <CitationChip key={sid} sourceId={sid} />
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Tradition Picker Modal (All 31 Models) */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close picker backdrop"
            onClick={() => setPickerOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px] cursor-pointer"
          />
          <div
            className="relative z-10 flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              boxShadow: "var(--shadow-drawer)",
            }}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  Select Traditions to Compare
                </h2>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Choose any combination of the {cosmology.stats.total_models} models to align in the matrix.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg border p-1.5 cursor-pointer"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-secondary)",
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b" style={{ borderColor: "var(--border-hairline)" }}>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--ink-muted)" }}
                />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Filter by tradition or domain…"
                  className="w-full rounded-lg border py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--accent-brass)]"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-canvas)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-1.5">
              {pickerModels.map((m) => {
                const isPinned = pinnedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => togglePin(m.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left cursor-pointer transition-colors"
                    style={{
                      borderColor: isPinned
                        ? "var(--accent-brass)"
                        : "var(--border-hairline)",
                      backgroundColor: isPinned
                        ? "var(--accent-brass-soft)"
                        : "var(--bg-surface-subtle)",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">
                        {m.tradition_name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px]" style={{ color: "var(--ink-muted)" }}>
                        <span style={{ color: DOMAIN_ACCENTS[m.domain_id] }}>
                          {DOMAIN_SHORT_LABELS[m.domain_id]}
                        </span>
                        <span>·</span>
                        <span>{m.layer_count} layers</span>
                        <span>·</span>
                        <span>{m.strata_covered.length}/8 strata</span>
                      </div>
                    </div>
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded border"
                      style={{
                        borderColor: isPinned
                          ? "var(--accent-brass)"
                          : "var(--border-hairline)",
                        backgroundColor: isPinned
                          ? "var(--accent-brass)"
                          : "transparent",
                        color: "var(--bg-canvas)",
                      }}
                    >
                      {isPinned && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="flex items-center justify-between border-t px-5 py-3"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <span className="font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
                {pinnedIds.length} traditions selected
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg border px-4 py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  borderColor: "var(--accent-brass)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Layer Detail Drawer */}
      {inspected && (
        <LayerDetailDrawer
          model={inspected.model}
          layer={inspected.layer}
          stratum={cosmology.strata.find((s) => s.id === inspected.layer.stratum_id)}
          allStrata={cosmology.strata}
          onSelectLayer={(layer) => setInspected({ model: inspected.model, layer })}
          onClose={() => setInspected(null)}
        />
      )}
    </div>
  );
}

export default CosmologyPage;
