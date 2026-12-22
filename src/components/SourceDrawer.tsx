import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GitBranch,
  Library,
  X,
} from "lucide-react";
import { useData } from "../context/DataContext";
import {
  CORE_QUESTION_LABELS,
  EPISTEMIC_LABELS,
  type PriorityTier,
} from "../types/data";
import { DomainPill } from "./DomainPill";
import { ConvergenceBadge } from "./ConvergenceBadge";

const PRIORITY_STYLES: Record<PriorityTier, { bg: string; color: string }> = {
  S: { bg: "var(--accent-brass-soft)", color: "var(--accent-brass)" },
  A: { bg: "var(--accent-celadon-soft)", color: "var(--accent-celadon)" },
  B: { bg: "var(--accent-celestial-soft)", color: "var(--accent-celestial)" },
  C: { bg: "var(--bg-surface-elevated)", color: "var(--ink-muted)" },
};

export function SourceDrawer() {
  const { activeSourceId, closeSource, resolveSource, catalog, claims } = useData();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!activeSourceId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSource();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSourceId, closeSource]);

  const source = useMemo(
    () => (activeSourceId ? resolveSource(activeSourceId) : undefined),
    [activeSourceId, resolveSource]
  );

  const l2Name = useMemo(() => {
    if (!source || !catalog) return null;
    const domain = catalog.domains.find((d) => d.domain_id === source.domain_id);
    const l2 = domain?.level2_subjects.find((s) => s.id === source.level2_subject_id);
    return l2?.name || source.level2_subject_id;
  }, [source, catalog]);

  const linkedClaims = useMemo(() => {
    if (!source || !claims) return [];
    return claims.claims.filter((c) => c.source_ids.includes(source.id));
  }, [source, claims]);

  if (!activeSourceId) return null;

  const handleCopyId = () => {
    const idToCopy = source?.id || activeSourceId;
    navigator.clipboard?.writeText(idToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Source Archive Inspection Drawer"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={closeSource}
      />

      {/* Drawer Panel */}
      <aside
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          boxShadow: "var(--shadow-drawer)",
        }}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5 shrink-0"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface-subtle)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="font-mono-code text-xs truncate"
              style={{ color: "var(--accent-brass)" }}
            >
              {source?.id || activeSourceId}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono-code text-[10px] cursor-pointer"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-muted)",
              }}
              title="Copy canonical source ID"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" style={{ color: "var(--accent-celadon)" }} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy ID
                </>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={closeSource}
            aria-label="Close source drawer"
            className="rounded-md p-1.5 transition-colors cursor-pointer hover:opacity-80"
            style={{ color: "var(--ink-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {!catalog ? (
            <div className="py-12 text-center font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
              Loading canonical source record…
            </div>
          ) : !source ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-xl" style={{ color: "var(--ink-primary)" }}>
                Source record not found
              </p>
              <p className="font-mono-code text-xs" style={{ color: "var(--ink-muted)" }}>
                Requested ID: {activeSourceId}
              </p>
            </div>
          ) : (
            <>
              {/* Badges row */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded px-2 py-0.5 font-mono-code text-[11px] font-semibold"
                  style={{
                    backgroundColor: PRIORITY_STYLES[source.priority_tier].bg,
                    color: PRIORITY_STYLES[source.priority_tier].color,
                  }}
                >
                  Tier {source.priority_tier}
                </span>
                <span
                  className="inline-flex items-center rounded border px-2 py-0.5 font-mono-code text-[11px]"
                  style={{
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {EPISTEMIC_LABELS[source.epistemic_category] || source.epistemic_category}
                </span>
                <span
                  className="inline-flex items-center rounded border px-2 py-0.5 font-mono-code text-[11px] uppercase"
                  style={{
                    borderColor: "var(--border-hairline)",
                    color: "var(--ink-muted)",
                  }}
                >
                  {source.type.replace(/_/g, " ")}
                </span>
                {source.year_or_span && (
                  <span
                    className="font-mono-code text-xs"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {source.year_or_span}
                  </span>
                )}
              </div>

              {/* Title & Authors */}
              <div>
                <h2
                  className="font-display text-2xl sm:text-3xl font-semibold leading-tight"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {source.title}
                </h2>
                {source.authors_or_channels.length > 0 && (
                  <p className="mt-1.5 text-sm" style={{ color: "var(--ink-secondary)" }}>
                    By {source.authors_or_channels.join(", ")}
                  </p>
                )}
                {source.purported_source_entity && (
                  <p className="mt-1 text-xs" style={{ color: "var(--ink-muted)" }}>
                    Purported Source / Attribution:{" "}
                    <span style={{ color: "var(--accent-brass)" }}>
                      {source.purported_source_entity}
                    </span>
                  </p>
                )}
              </div>

              {/* Domain & Subject */}
              <div className="flex flex-wrap items-center gap-2">
                <DomainPill domainId={source.domain_id} />
                {source.secondary_domains.map((sd) => (
                  <DomainPill key={sd} domainId={sd} className="opacity-75" />
                ))}
              </div>
              {l2Name && (
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Subject Shelf:{" "}
                  <span style={{ color: "var(--ink-secondary)" }}>{l2Name}</span>
                </p>
              )}

              {/* Verified URL CTA */}
              {source.url && (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:brightness-110"
                  style={{
                    borderColor: source.url_verified
                      ? "color-mix(in srgb, var(--accent-celadon) 42%, transparent)"
                      : "var(--border-hairline)",
                    backgroundColor: source.url_verified
                      ? "var(--accent-celadon-soft)"
                      : "var(--bg-surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {source.url_verified && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--accent-celadon)" }}
                      />
                    )}
                    <span className="truncate font-mono-code text-xs">
                      {source.url.replace(/^https?:\/\//, "")}
                    </span>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0" style={{ color: "var(--accent-brass)" }} />
                </a>
              )}

              {/* Summary */}
              <div>
                <h3
                  className="font-mono-code text-[11px] uppercase tracking-widest mb-1.5"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Archival Summary
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--ink-primary)" }}>
                  {source.summary}
                </p>
              </div>

              {/* Controversies / Caveats */}
              {source.controversies_or_caveats && (
                <div
                  className="rounded-lg border p-3.5 space-y-1.5"
                  style={{
                    borderColor: "color-mix(in srgb, var(--accent-terracotta) 34%, transparent)",
                    backgroundColor: "var(--accent-terracotta-soft)",
                  }}
                >
                  <div className="flex items-center gap-1.5 font-mono-code text-[11px] uppercase tracking-wider font-medium" style={{ color: "var(--accent-terracotta)" }}>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Epistemic Caveats & Critical Context
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--ink-primary)" }}>
                    {source.controversies_or_caveats}
                  </p>
                </div>
              )}

              {/* Core Questions */}
              {source.core_questions.length > 0 && (
                <div>
                  <h3
                    className="font-mono-code text-[11px] uppercase tracking-widest mb-2"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Core Questions Addressed
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {source.core_questions.map((cq) => (
                      <Link
                        key={cq}
                        to={`/catalog?question=${cq}`}
                        onClick={closeSource}
                        className="rounded border px-2 py-0.5 text-xs transition-colors hover:brightness-110"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--bg-surface-subtle)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        {CORE_QUESTION_LABELS[cq] || cq}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Concepts */}
              {source.key_concepts.length > 0 && (
                <div>
                  <h3
                    className="font-mono-code text-[11px] uppercase tracking-widest mb-2"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Key Concepts
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {source.key_concepts.map((kc) => (
                      <span
                        key={kc}
                        className="rounded-full border px-2.5 py-0.5 text-xs"
                        style={{
                          borderColor: "var(--border-hairline)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        {kc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notable Cross-Links */}
              {source.notable_cross_links.length > 0 && (
                <div>
                  <h3
                    className="font-mono-code text-[11px] uppercase tracking-widest mb-1.5"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Cross-Tradition Parallels & Links
                  </h3>
                  <ul className="space-y-1.5 text-xs" style={{ color: "var(--ink-secondary)" }}>
                    {source.notable_cross_links.map((link, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span style={{ color: "var(--accent-brass)" }}>•</span>
                        <span>{link}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Linked Claims */}
              {linkedClaims.length > 0 && (
                <div>
                  <h3
                    className="font-mono-code text-[11px] uppercase tracking-widest mb-2"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Extracted Claims Citing This Source ({linkedClaims.length})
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
                          <span
                            className="font-mono-code text-[10px]"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {clm.id}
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
            </>
          )}
        </div>

        {/* Drawer Footer */}
        {source && (
          <div
            className="flex items-center justify-between gap-2 border-t px-5 py-3 shrink-0"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
            }}
          >
            <Link
              to={`/catalog?domain=${source.domain_id}&q=${encodeURIComponent(source.title.slice(0, 32))}`}
              onClick={closeSource}
              className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
              style={{ color: "var(--ink-secondary)" }}
            >
              <Library className="h-3.5 w-3.5" />
              View in Catalog
            </Link>
            <Link
              to={`/graph?node=${encodeURIComponent(source.id)}`}
              onClick={closeSource}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Inspect in Graph
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
