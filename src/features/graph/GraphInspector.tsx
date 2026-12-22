import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  Focus,
  Sparkles,
  X,
} from "lucide-react";
import {
  CORE_QUESTION_LABELS,
  EPISTEMIC_LABELS,
  type GraphEdge,
  type GraphEdgeType,
  type GraphNode,
} from "../../types/data";
import { DomainPill } from "../../components/DomainPill";
import { ConvergenceBadge } from "../../components/ConvergenceBadge";
import {
  ALL_EDGE_TYPES,
  EDGE_TYPE_META,
  NODE_TYPE_META,
} from "./graphConstants";

interface NeighborItem {
  edge: GraphEdge;
  other: GraphNode;
  direction: "out" | "in";
}

interface GraphInspectorProps {
  node: GraphNode;
  connectedEdges: NeighborItem[];
  isNeighborhoodFocus: boolean;
  onToggleNeighborhoodFocus: () => void;
  onJumpToNode: (nodeId: string) => void;
  onOpenSource: (sourceId: string) => void;
  onOpenEntity: (entityId: string) => void;
  onClose: () => void;
}

const PRIORITY_EDGE_ORDER: GraphEdgeType[] = [
  "agrees_with",
  "contradicts",
  "parallels",
  "cross_references",
  "mentions",
  "belongs_to",
];

export function GraphInspector({
  node,
  connectedEdges,
  isNeighborhoodFocus,
  onToggleNeighborhoodFocus,
  onJumpToNode,
  onOpenSource,
  onOpenEntity,
  onClose,
}: GraphInspectorProps) {
  const [expandedGroups, setExpandedGroups] = useState<
    Partial<Record<GraphEdgeType, boolean>>
  >({
    agrees_with: true,
    contradicts: true,
    parallels: true,
    cross_references: true,
  });

  const grouped = useMemo(() => {
    const map = new Map<GraphEdgeType, NeighborItem[]>();
    for (const t of ALL_EDGE_TYPES) map.set(t, []);
    for (const item of connectedEdges) {
      map.get(item.edge.type)?.push(item);
    }
    // Sort each group by descending weight (per verifier-graph note!)
    for (const [, list] of map) {
      list.sort(
        (a, b) =>
          b.edge.weight - a.edge.weight ||
          b.other.degree - a.other.degree ||
          a.other.label.localeCompare(b.other.label)
      );
    }
    return map;
  }, [connectedEdges]);

  const toggleGroup = (t: GraphEdgeType) =>
    setExpandedGroups((prev) => ({ ...prev, [t]: !prev[t] }));

  return (
    <aside
      aria-label="Node Inspector"
      className="absolute top-3 right-3 bottom-3 z-30 flex w-[min(370px,calc(100%-24px))] flex-col overflow-hidden rounded-xl border backdrop-blur-md"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-surface) 95%, transparent)",
        borderColor: "var(--border-strong)",
        boxShadow: "var(--shadow-drawer)",
      }}
    >
      {/* Header */}
      <div
        className="flex items-start justify-between gap-3 border-b px-4 py-3.5"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="rounded px-1.5 py-0.5 font-mono-code text-[10px] uppercase tracking-wider"
              style={{
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              {NODE_TYPE_META[node.type]?.label || node.type}
            </span>
            <DomainPill domainId={node.domain_id} />
            {node.priority_tier && (
              <span
                className="rounded border px-1.5 py-0.5 font-mono-code text-[10px] font-semibold"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--accent-brass)",
                }}
              >
                Tier {node.priority_tier}
              </span>
            )}
          </div>
          <h2 className="font-display text-xl font-semibold leading-snug">
            {node.label}
          </h2>
          <div
            className="font-mono-code text-[10px] truncate"
            style={{ color: "var(--ink-muted)" }}
          >
            {node.id}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="rounded-lg border p-1.5 cursor-pointer transition-colors hover:brightness-110"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface-subtle)",
            color: "var(--ink-secondary)",
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {/* Metrics strip */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Degree", val: node.degree },
            { label: "Cross-Dom", val: node.cross_domain_degree },
            { label: "Weighted", val: node.weighted_degree.toFixed(1) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border px-2.5 py-2 text-center"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
              }}
            >
              <div className="font-mono-code text-sm font-semibold tabular-nums">
                {stat.val}
              </div>
              <div
                className="font-mono-code text-[9px] uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Tags */}
        {(node.convergence_tier ||
          node.epistemic_category ||
          node.core_question ||
          (node.core_questions && node.core_questions.length > 0)) && (
          <div className="flex flex-wrap gap-1.5">
            {node.convergence_tier && (
              <ConvergenceBadge tier={node.convergence_tier} compact />
            )}
            {node.epistemic_category && (
              <span
                className="rounded border px-2 py-0.5 text-[11px]"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-secondary)",
                }}
              >
                {EPISTEMIC_LABELS[node.epistemic_category] ||
                  node.epistemic_category}
              </span>
            )}
            {node.core_question && (
              <span
                className="rounded border px-2 py-0.5 text-[11px]"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--accent-celestial-soft)",
                  color: "var(--accent-celestial)",
                }}
              >
                {CORE_QUESTION_LABELS[node.core_question] || node.core_question}
              </span>
            )}
          </div>
        )}

        {/* Summary */}
        {node.summary && (
          <p
            className="text-xs leading-relaxed"
            style={{ color: "var(--ink-secondary)" }}
          >
            {node.summary}
          </p>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleNeighborhoodFocus}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
            style={{
              borderColor: isNeighborhoodFocus
                ? "var(--accent-brass)"
                : "var(--border-hairline)",
              backgroundColor: isNeighborhoodFocus
                ? "var(--accent-brass-soft)"
                : "var(--bg-surface-subtle)",
              color: isNeighborhoodFocus
                ? "var(--accent-brass)"
                : "var(--ink-primary)",
            }}
          >
            <Focus className="h-3.5 w-3.5" />
            {isNeighborhoodFocus ? "Exit Ego Focus" : "Isolate Neighborhood"}
          </button>

          {node.type === "source" && (
            <button
              type="button"
              onClick={() => onOpenSource(node.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
              style={{
                borderColor: "color-mix(in srgb, var(--accent-brass) 45%, transparent)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Open Source Dossier
            </button>
          )}

          {node.type === "entity" && (
            <button
              type="button"
              onClick={() => onOpenEntity(node.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
              style={{
                borderColor: "color-mix(in srgb, var(--accent-celestial) 45%, transparent)",
                backgroundColor: "var(--accent-celestial-soft)",
                color: "var(--accent-celestial)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Open Entity Dossier
            </button>
          )}

          {node.url && (
            <a
              href={node.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors hover:brightness-110"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface-subtle)",
                color: "var(--ink-secondary)",
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              External Link
            </a>
          )}
        </div>

        {/* Connected edges grouped by type */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <h3
              className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest"
              style={{ color: "var(--ink-muted)" }}
            >
              <Compass className="h-3 w-3" />
              Connected Edges ({connectedEdges.length})
            </h3>
            <span
              className="font-mono-code text-[9px]"
              style={{ color: "var(--ink-muted)" }}
            >
              sorted by weight ↓
            </span>
          </div>

          {PRIORITY_EDGE_ORDER.map((edgeType) => {
            const list = grouped.get(edgeType) || [];
            if (list.length === 0) return null;
            const meta = EDGE_TYPE_META[edgeType];
            const isOpen = Boolean(expandedGroups[edgeType]);
            const visibleList = isOpen ? list.slice(0, 40) : [];

            return (
              <div
                key={edgeType}
                className="rounded-lg border overflow-hidden"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(edgeType)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium cursor-pointer hover:brightness-110"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span>{meta.label}</span>
                  </span>
                  <span
                    className="font-mono-code text-[10px] tabular-nums"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {list.length} {isOpen ? "−" : "+"}
                  </span>
                </button>

                {isOpen && (
                  <div
                    className="divide-y border-t"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    {visibleList.map((item) => {
                      const isLexicalTail =
                        (edgeType === "agrees_with" ||
                          edgeType === "contradicts") &&
                        item.edge.weight < 1.7;
                      return (
                        <div
                          key={item.edge.id}
                          className="px-3 py-2 space-y-1 transition-colors"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onJumpToNode(item.other.id)}
                              className="group flex min-w-0 items-center gap-1 text-left text-xs font-medium cursor-pointer hover:underline"
                              style={{ color: "var(--ink-primary)" }}
                            >
                              <span className="truncate">{item.other.label}</span>
                              <ArrowRight
                                className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                                style={{ color: "var(--accent-brass)" }}
                              />
                            </button>
                            <span
                              className="shrink-0 font-mono-code text-[10px] tabular-nums"
                              style={{
                                color: isLexicalTail
                                  ? "var(--ink-muted)"
                                  : meta.color,
                              }}
                              title={
                                isLexicalTail
                                  ? "Lower-confidence lexical match (< 1.7)"
                                  : `Edge weight: ${item.edge.weight}`
                              }
                            >
                              w {item.edge.weight.toFixed(2)}
                              {isLexicalTail ? "*" : ""}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span style={{ color: "var(--ink-muted)" }}>
                              {NODE_TYPE_META[item.other.type]?.short}
                            </span>
                            {item.edge.cross_domain && (
                              <span
                                className="rounded px-1 font-mono-code text-[9px]"
                                style={{
                                  backgroundColor: "var(--accent-brass-soft)",
                                  color: "var(--accent-brass)",
                                }}
                              >
                                cross-domain
                              </span>
                            )}
                            {item.other.type === "source" && (
                              <button
                                type="button"
                                onClick={() => onOpenSource(item.other.id)}
                                className="cursor-pointer underline opacity-80 hover:opacity-100"
                                style={{ color: "var(--accent-brass)" }}
                              >
                                source
                              </button>
                            )}
                            {item.other.type === "entity" && (
                              <button
                                type="button"
                                onClick={() => onOpenEntity(item.other.id)}
                                className="cursor-pointer underline opacity-80 hover:opacity-100"
                                style={{ color: "var(--accent-celestial)" }}
                              >
                                dossier
                              </button>
                            )}
                          </div>
                          {item.edge.rationale && (
                            <p
                              className="text-[11px] leading-snug line-clamp-2"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              {item.edge.rationale}
                            </p>
                          )}
                        </div>
                      );
                    })}
                    {list.length > 40 && (
                      <div
                        className="px-3 py-1.5 font-mono-code text-[10px] text-center"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Showing top 40 of {list.length} edges by weight
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
