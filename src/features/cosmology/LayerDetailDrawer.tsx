import { useEffect } from "react";
import { ArrowLeftRight, Layers, X } from "lucide-react";
import {
  type CosmologyLayer,
  type CosmologyModel,
  type CosmologyStratum,
} from "../../types/data";
import { DomainPill } from "../../components/DomainPill";
import { CitationChip } from "../../components/CitationChip";

interface LayerDetailDrawerProps {
  model: CosmologyModel;
  layer: CosmologyLayer;
  stratum: CosmologyStratum | undefined;
  allStrata: CosmologyStratum[];
  onSelectLayer: (layer: CosmologyLayer) => void;
  onClose: () => void;
}

export function LayerDetailDrawer({
  model,
  layer,
  stratum,
  allStrata,
  onSelectLayer,
  onClose,
}: LayerDetailDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const stratumLabelById = new Map(allStrata.map((s) => [s.id, s.short_label]));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close layer inspector backdrop"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Drawer panel */}
      <aside
        aria-label="Cosmology Layer Inspector"
        className="relative z-10 flex h-full w-[min(460px,100vw)] flex-col border-l"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-drawer)",
        }}
      >
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <DomainPill domainId={model.domain_id} />
              {stratum && (
                <span
                  className="rounded border px-2 py-0.5 font-mono-code text-[10px]"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--accent-brass-soft)",
                    color: "var(--accent-brass)",
                  }}
                >
                  {stratum.short_label}
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl font-semibold leading-snug">
              {layer.name}
            </h2>
            <div
              className="font-mono-code text-[11px]"
              style={{ color: "var(--ink-muted)" }}
            >
              {layer.level} · {model.tradition_name}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg border p-1.5 cursor-pointer hover:brightness-110"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
              color: "var(--ink-secondary)",
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Layer description */}
          <div className="space-y-2">
            <h3
              className="font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--accent-brass)" }}
            >
              Ontological Description
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ink-primary)" }}>
              {layer.description}
            </p>
          </div>

          {/* Comparable cross-tradition bridges */}
          {layer.comparable_to.length > 0 && (
            <div className="space-y-2.5">
              <h3
                className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest"
                style={{ color: "var(--accent-celadon)" }}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Cross-Tradition Parallels
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {layer.comparable_to.map((ref) => (
                  <span
                    key={ref}
                    className="rounded-md border px-2.5 py-1 text-xs"
                    style={{
                      borderColor:
                        "color-mix(in srgb, var(--accent-celadon) 38%, transparent)",
                      backgroundColor: "var(--accent-celadon-soft)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    {ref}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tradition spacetime framework */}
          <div
            className="rounded-lg border p-4 space-y-1.5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
            }}
          >
            <div
              className="font-mono-code text-[10px] uppercase tracking-wider"
              style={{ color: "var(--ink-muted)" }}
            >
              Spacetime / Time-Space Framework
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
              {model.spacetime_framework}
            </p>
          </div>

          {/* Primary source links */}
          {model.source_ids.length > 0 && (
            <div className="space-y-2">
              <h3
                className="font-mono-code text-[10px] uppercase tracking-widest"
                style={{ color: "var(--ink-muted)" }}
              >
                Primary Sources ({model.source_ids.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {model.source_ids.map((sid) => (
                  <CitationChip key={sid} sourceId={sid} />
                ))}
              </div>
            </div>
          )}

          {/* Sibling layers in this model */}
          <div className="space-y-2">
            <h3
              className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--ink-muted)" }}
            >
              <Layers className="h-3.5 w-3.5" />
              All {model.layer_count} Layers in This Model
            </h3>
            <div className="space-y-1.5">
              {model.layers.map((sib) => {
                const isCurrent = sib.layer_index === layer.layer_index;
                return (
                  <button
                    key={`${sib.level}-${sib.layer_index}`}
                    type="button"
                    onClick={() => onSelectLayer(sib)}
                    className="w-full rounded-lg border px-3 py-2 text-left cursor-pointer transition-colors hover:border-[var(--border-strong)]"
                    style={{
                      borderColor: isCurrent
                        ? "var(--accent-brass)"
                        : "var(--border-hairline)",
                      backgroundColor: isCurrent
                        ? "var(--accent-brass-soft)"
                        : "var(--bg-surface-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium truncate">
                        {sib.name}
                      </span>
                      <span
                        className="font-mono-code text-[10px] shrink-0"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {stratumLabelById.get(sib.stratum_id) ?? sib.level}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
