import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookMarked, Compass, GitBranch, Layers, Sparkles, X } from "lucide-react";
import { useData } from "../context/DataContext";
import { DOMAIN_SHORT_LABELS } from "../types/data";
import { DomainPill } from "./DomainPill";
import { CitationChip, EntityChip } from "./CitationChip";
import { ConvergenceBadge } from "./ConvergenceBadge";

export function EntityDrawer() {
  const {
    activeEntityId,
    closeEntity,
    resolveEntity,
    entities,
    claims,
    summary,
  } = useData();
  const navigate = useNavigate();
  const [perspectiveIdx, setPerspectiveIdx] = useState(0);

  useEffect(() => {
    setPerspectiveIdx(0);
  }, [activeEntityId]);

  useEffect(() => {
    if (!activeEntityId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEntity();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeEntityId, closeEntity]);

  const entity = useMemo(
    () => (activeEntityId ? resolveEntity(activeEntityId) : undefined),
    [activeEntityId, resolveEntity]
  );

  const linkedClaims = useMemo(() => {
    if (!entity || !claims) return [];
    const set = new Set(entity.linked_claim_ids);
    return claims.claims.filter((c) => set.has(c.id));
  }, [entity, claims]);

  const linkedEssays = useMemo(() => {
    if (!entity || !summary) return [];
    const set = new Set(entity.linked_essay_slugs);
    return summary.featured_essays.filter((e) => set.has(e.slug));
  }, [entity, summary]);

  if (!activeEntityId) return null;

  const activePerspective =
    entity?.dossier_perspectives[perspectiveIdx] ||
    entity?.dossier_perspectives[0] ||
    null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Entity Dossier Drawer"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={closeEntity}
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          boxShadow: "var(--shadow-drawer)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5 shrink-0"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface-subtle)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-celestial)" }} />
            <span className="font-mono-code text-xs truncate" style={{ color: "var(--accent-celestial)" }}>
              {entity?.id || activeEntityId}
            </span>
            {entity && (
              <span
                className="rounded border px-1.5 py-0.5 font-mono-code text-[10px] uppercase"
                style={{ borderColor: "var(--border-hairline)", color: "var(--ink-muted)" }}
              >
                {entity.entity_type.replace(/_/g, " ")}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {entity && (
              <button
                type="button"
                onClick={() => {
                  closeEntity();
                  navigate(`/graph?entities=${encodeURIComponent(entity.id)}&mode=entities`);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Explore in Entity Graph</span>
                <span className="sm:hidden">Entity Graph</span>
              </button>
            )}
            <button
              type="button"
              onClick={closeEntity}
              aria-label="Close entity dossier"
              className="rounded-md p-1.5 cursor-pointer hover:opacity-80"
              style={{ color: "var(--ink-secondary)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {!entities ? (
            <div className="py-12 text-center font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
              Loading entity dossier…
            </div>
          ) : !entity ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-xl">Entity record not found</p>
              <p className="font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
                Requested ID: {activeEntityId}
              </p>
            </div>
          ) : (
            <>
              {/* Title & Aliases */}
              <div>
                <h2 className="font-display text-3xl font-semibold leading-tight" style={{ color: "var(--ink-primary)" }}>
                  {entity.name}
                </h2>
                {entity.aliases.length > 0 && (
                  <p className="mt-1 text-xs" style={{ color: "var(--ink-muted)" }}>
                    Also known as: {entity.aliases.join(" · ")}
                  </p>
                )}
              </div>

              {/* Connectivity Strip */}
              <div
                className="grid grid-cols-3 gap-3 rounded-lg border p-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                }}
              >
                <div>
                  <div className="font-mono-code text-lg font-semibold" style={{ color: "var(--accent-brass)" }}>
                    {entity.domains.length}
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    Macro-Domains
                  </div>
                </div>
                <div>
                  <div className="font-mono-code text-lg font-semibold" style={{ color: "var(--accent-celadon)" }}>
                    {entity.linked_source_ids.length}
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    Linked Sources
                  </div>
                </div>
                <div>
                  <div className="font-mono-code text-lg font-semibold" style={{ color: "var(--accent-celestial)" }}>
                    {entity.linked_claim_ids.length}
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    Linked Claims
                  </div>
                </div>
              </div>

              {/* Domains */}
              <div className="flex flex-wrap gap-1.5">
                {entity.domains.map((d) => (
                  <DomainPill key={d} domainId={d} />
                ))}
              </div>

              {/* Brief Overview */}
              {entity.brief_description && (
                <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                  {entity.brief_description}
                </p>
              )}

              {/* Multi-domain Dossier Perspectives */}
              {activePerspective && (
                <div
                  className="rounded-lg border p-4 space-y-3"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--bg-surface-subtle)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--accent-brass)" }}>
                      <Layers className="h-3.5 w-3.5" />
                      Comparative Entity Dossier
                    </div>
                    {entity.dossier_perspectives.length > 1 && (
                      <div className="flex gap-1">
                        {entity.dossier_perspectives.map((p, i) => (
                          <button
                            key={p.domain_id}
                            type="button"
                            onClick={() => setPerspectiveIdx(i)}
                            className="rounded px-2 py-0.5 font-mono-code text-[10px] cursor-pointer border"
                            style={{
                              borderColor:
                                i === perspectiveIdx
                                  ? "var(--accent-brass)"
                                  : "var(--border-hairline)",
                              backgroundColor:
                                i === perspectiveIdx
                                  ? "var(--accent-brass-soft)"
                                  : "transparent",
                              color:
                                i === perspectiveIdx
                                  ? "var(--accent-brass)"
                                  : "var(--ink-muted)",
                            }}
                          >
                            {DOMAIN_SHORT_LABELS[p.domain_id]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {activePerspective.origin_or_realm && (
                    <div className="text-xs">
                      <span className="font-mono-code uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
                        Origin / Realm:{" "}
                      </span>
                      <span style={{ color: "var(--ink-primary)" }}>
                        {activePerspective.origin_or_realm}
                      </span>
                    </div>
                  )}

                  {activePerspective.role_and_alleged_intent && (
                    <div className="text-xs">
                      <span className="font-mono-code uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
                        Attributed Role & Intent:{" "}
                      </span>
                      <span style={{ color: "var(--ink-primary)" }}>
                        {activePerspective.role_and_alleged_intent}
                      </span>
                    </div>
                  )}

                  {activePerspective.detailed_profile && (
                    <p className="text-sm leading-relaxed pt-1" style={{ color: "var(--ink-primary)" }}>
                      {activePerspective.detailed_profile}
                    </p>
                  )}
                </div>
              )}

              {/* Cross-domain Parallels */}
              {entity.cross_domain_parallels.length > 0 && (
                <div>
                  <h3 className="font-mono-code text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--ink-muted)" }}>
                    Cross-Domain Parallels
                  </h3>
                  <ul className="space-y-1.5 text-xs" style={{ color: "var(--ink-secondary)" }}>
                    {entity.cross_domain_parallels.map((p, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span style={{ color: "var(--accent-celadon)" }}>→</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Related Entities */}
              {entity.related_entity_ids.length > 0 && (
                <div>
                  <h3 className="font-mono-code text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--ink-muted)" }}>
                    Related Entities ({entity.related_entity_ids.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {entity.related_entity_ids.map((rid) => (
                      <EntityChip key={rid} entityId={rid} />
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Sources */}
              {entity.linked_source_ids.length > 0 && (
                <div>
                  <h3 className="font-mono-code text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--ink-muted)" }}>
                    Primary & Citing Sources ({entity.linked_source_ids.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {entity.linked_source_ids.slice(0, 18).map((sid) => (
                      <CitationChip key={sid} sourceId={sid} />
                    ))}
                    {entity.linked_source_ids.length > 18 && (
                      <span className="font-mono-code text-[11px] self-center px-1" style={{ color: "var(--ink-muted)" }}>
                        +{entity.linked_source_ids.length - 18} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Linked Claims */}
              {linkedClaims.length > 0 && (
                <div>
                  <h3 className="font-mono-code text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--ink-muted)" }}>
                    Associated Comparative Claims ({linkedClaims.length})
                  </h3>
                  <div className="space-y-2">
                    {linkedClaims.slice(0, 8).map((clm) => (
                      <div
                        key={clm.id}
                        className="rounded-lg border p-3 space-y-1.5"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface-subtle)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code text-[10px]" style={{ color: "var(--ink-muted)" }}>
                            {clm.id} · {DOMAIN_SHORT_LABELS[clm.domain_id]}
                          </span>
                          {clm.convergence_tier && (
                            <ConvergenceBadge tier={clm.convergence_tier} compact />
                          )}
                        </div>
                        <p className="text-xs font-semibold" style={{ color: "var(--ink-primary)" }}>
                          {clm.claim_title}
                        </p>
                        <p className="text-xs leading-relaxed line-clamp-3" style={{ color: "var(--ink-secondary)" }}>
                          {clm.claim_text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Essays */}
              {linkedEssays.length > 0 && (
                <div>
                  <h3 className="font-mono-code text-[11px] uppercase tracking-widest mb-2" style={{ color: "var(--ink-muted)" }}>
                    Featured in Synthesis Essays
                  </h3>
                  <div className="space-y-1.5">
                    {linkedEssays.map((es) => (
                      <Link
                        key={es.slug}
                        to={`/questions/${es.slug}`}
                        onClick={closeEntity}
                        className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors hover:brightness-110"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface-subtle)",
                          color: "var(--ink-primary)",
                        }}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <BookMarked className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-brass)" }} />
                          <span className="truncate">{es.title}</span>
                        </span>
                        <span className="font-mono-code text-[10px] shrink-0" style={{ color: "var(--ink-muted)" }}>
                          {es.reading_time_minutes}m
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {entity && (
          <div
            className="flex items-center justify-between gap-2 border-t px-5 py-3 shrink-0"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
            }}
          >
            <Link
              to={`/entities?q=${encodeURIComponent(entity.name)}`}
              onClick={closeEntity}
              className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
              style={{ color: "var(--ink-secondary)" }}
            >
              <Compass className="h-3.5 w-3.5" />
              All Entities
            </Link>
            <Link
              to={`/graph?entities=${encodeURIComponent(entity.id)}&mode=entities`}
              onClick={closeEntity}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Explore in Entity Graph
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
