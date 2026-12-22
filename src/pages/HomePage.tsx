import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookMarked,
  Compass,
  Database,
  GitBranch,
  Layers,
  Library,
  Orbit,
  Scale,
  Search,
  Sparkles,
  Telescope,
  Users,
} from "lucide-react";
import { useData } from "../context/DataContext";
import { ConvergenceBadge } from "../components/ConvergenceBadge";
import { DomainPill } from "../components/DomainPill";
import { LoadingState } from "../components/LoadingState";
import {
  CONVERGENCE_TIER_META,
  type ConvergenceTier,
} from "../types/data";

export function HomePage() {
  const { summary, openSearch, openEntity } = useData();
  const [clusterTab, setClusterTab] = useState<1 | 4>(1);

  if (!summary) {
    return <LoadingState label="Initializing Comparative Observatory…" />;
  }

  const { counts } = summary;
  const visibleClusters = summary.featured_clusters.filter(
    (c) => c.tier === clusterTab
  );

  return (
    <div className="animate-fade-rise">
      {/* ── HERO SECTION ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b observatory-hero-bg" style={{ borderColor: "var(--border-hairline)" }}>
        {/* Fine Astronomical Astrolabe SVG Ornament */}
        <svg
          viewBox="0 0 900 900"
          className="pointer-events-none absolute right-[-220px] top-[-180px] h-[680px] w-[680px] opacity-35 sm:opacity-45"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="450" cy="450" r="410" stroke="var(--star-grid-color)" strokeWidth="1" />
          <circle cx="450" cy="450" r="320" stroke="var(--star-grid-color)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="450" cy="450" r="230" stroke="var(--star-grid-color)" strokeWidth="1" />
          <circle cx="450" cy="450" r="140" stroke="var(--star-grid-color)" strokeWidth="1" strokeDasharray="2 5" />
          <line x1="450" y1="20" x2="450" y2="880" stroke="var(--star-grid-color)" strokeWidth="1" />
          <line x1="20" y1="450" x2="880" y2="450" stroke="var(--star-grid-color)" strokeWidth="1" />
          <line x1="150" y1="150" x2="750" y2="750" stroke="var(--star-grid-color)" strokeWidth="0.8" />
          <line x1="750" y1="150" x2="150" y2="750" stroke="var(--star-grid-color)" strokeWidth="0.8" />
          <circle cx="450" cy="130" r="4" fill="var(--accent-brass)" fillOpacity="0.6" />
          <circle cx="680" cy="450" r="3.5" fill="var(--accent-celadon)" fillOpacity="0.65" />
          <circle cx="288" cy="612" r="3" fill="var(--accent-celestial)" fillOpacity="0.6" />
        </svg>

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="max-w-3xl space-y-6">
            {/* Eyebrow Signal Pill */}
            <div
              className="inline-flex flex-wrap items-center gap-2 rounded-full border px-3.5 py-1 font-mono-code text-[11px] uppercase tracking-[0.14em]"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <span>{counts.sources} Sources</span>
              <span className="opacity-50">·</span>
              <span>{counts.domains} Traditions</span>
              <span className="opacity-50">·</span>
              <span>{counts.graph_nodes.toLocaleString()} Graph Nodes</span>
            </div>

            {/* Display Headline */}
            <h1
              className="font-display font-semibold tracking-tight leading-[1.03]"
              style={{
                fontSize: "clamp(2.5rem, 5.6vw, 4.5rem)",
                color: "var(--ink-primary)",
              }}
            >
              A Comparative Observatory of Human Cosmology &amp; Anomalous Traditions
            </h1>

            {/* Subtitle */}
            <p
              className="text-base sm:text-lg leading-relaxed max-w-2xl"
              style={{ color: "var(--ink-secondary)" }}
            >
              Mapping independent convergences, shared literary lineages, and sharp
              empirical contradictions across channeling corpora, declassified remote
              viewing, UAP records, ancient cosmogonies, esoteric treatises, clinical NDEs,
              and modern physics—with strict source attribution over assertion.
            </p>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/synthesis"
                className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all hover:brightness-110"
                style={{
                  backgroundColor: "var(--accent-brass)",
                  color: "#0B0D12",
                }}
              >
                <Compass className="h-4 w-4" />
                Read the Grand Synthesis ({counts.synthesis_answers ?? 10} Corpus Answers)
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/graph?mode=entities"
                className="inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-semibold transition-all hover:brightness-110"
                style={{
                  borderColor: "var(--accent-brass)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                <GitBranch className="h-4 w-4" />
                Explore Entity Graph
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:brightness-110"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--ink-primary)",
                }}
              >
                <Library className="h-4 w-4" style={{ color: "var(--accent-brass)" }} />
                Browse {counts.sources.toLocaleString()} Sources
              </Link>

              <Link
                to="/registry"
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:brightness-110"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--ink-primary)",
                }}
              >
                <Database className="h-4 w-4" style={{ color: "var(--accent-celadon)" }} />
                Master Registry &amp; Export
              </Link>

              <button
                type="button"
                onClick={openSearch}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm transition-colors cursor-pointer hover:brightness-110"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-surface-subtle)",
                  color: "var(--ink-secondary)",
                }}
              >
                <Search className="h-4 w-4" style={{ color: "var(--ink-muted)" }} />
                Search Archive
                <kbd
                  className="rounded border px-1.5 py-0.5 font-mono-code text-[10px]"
                  style={{ borderColor: "var(--border-hairline)", color: "var(--ink-muted)" }}
                >
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          {/* Live Corpus Metrics Strip */}
          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: "Canonical Sources",
                value: counts.sources.toLocaleString(),
                sub: `${counts.verified_urls} verified URLs`,
                to: "/catalog",
                accent: "var(--accent-brass)",
              },
              {
                label: "Mapped Entities",
                value: counts.entities.toLocaleString(),
                sub: `${counts.enriched_entities} rich dossiers`,
                to: "/entities",
                accent: "var(--accent-celestial)",
              },
              {
                label: "Extracted Claims",
                value: counts.claims.toLocaleString(),
                sub: `${counts.convergence_clusters} thematic clusters`,
                to: "/convergence",
                accent: "var(--accent-celadon)",
              },
              {
                label: "Graph Connections",
                value: counts.graph_edges.toLocaleString(),
                sub: `${counts.cross_domain_edges.toLocaleString()} cross-domain`,
                to: "/graph",
                accent: "var(--accent-brass)",
              },
              {
                label: "Cosmology & Time",
                value: `${counts.cosmology_models} / ${counts.timeline_events}`,
                sub: `${counts.cosmology_strata} strata · 7 eras`,
                to: "/cosmology",
                accent: "var(--accent-celadon)",
              },
              {
                label: "Essays & Books",
                value: `${counts.essays} / ${counts.books}`,
                sub: `${Math.round((counts.essay_words + counts.book_words) / 1000)}k words`,
                to: "/questions",
                accent: "var(--accent-terracotta)",
              },
            ].map((stat) => (
              <Link
                key={stat.label}
                to={stat.to}
                className="archive-card archive-card-interactive p-4 block"
              >
                <div
                  className="font-mono-code text-2xl font-semibold tracking-tight"
                  style={{ color: stat.accent }}
                >
                  {stat.value}
                </div>
                <div className="mt-1 text-xs font-medium" style={{ color: "var(--ink-primary)" }}>
                  {stat.label}
                </div>
                <div className="mt-0.5 font-mono-code text-[11px]" style={{ color: "var(--ink-muted)" }}>
                  {stat.sub}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 space-y-20 pt-16">
        {/* ── FLAGSHIP DISCOVERY PAIR ───────────────────────────────────── */}
        <section>
          <div className="mb-6">
            <div
              className="font-mono-code text-[11px] uppercase tracking-[0.16em] mb-1.5"
              style={{ color: "var(--accent-brass)" }}
            >
              New Flagship Reference Layers
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              Emergent Topics &amp; the Beings Encyclopedia
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Link
              to="/explorations"
              className="archive-card archive-card-interactive p-6 flex flex-col gap-4 relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-[2px]" style={{ backgroundColor: "var(--accent-celestial)" }} />
              <div className="flex items-center gap-3">
                <Orbit className="h-6 w-6" style={{ color: "var(--accent-celestial)" }} />
                <span className="font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--accent-celestial)" }}>
                  /explorations · {counts.exploratory_topics ?? 32} self-discovered topics
                </span>
              </div>
              <h3 className="font-display text-2xl font-semibold leading-snug">
                {counts.exploratory_topics ?? 32} Emergent Topics the Corpus Kept Asking
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                The Veil of Forgetting, the Hollow Moon, Mantid hierarchies, the Hitchhiker effect,
                yugas &amp; catastrophism — questions that surfaced recursively across traditions, each with
                a corpus consensus, attributed voices, agreements and contradictions.
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: "var(--accent-celestial)" }}>
                Open the topic dossiers <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
            <Link
              to="/beings"
              className="archive-card archive-card-interactive p-6 flex flex-col gap-4 relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-[2px]" style={{ backgroundColor: "var(--accent-brass)" }} />
              <div className="flex items-center gap-3">
                <Users className="h-6 w-6" style={{ color: "var(--accent-brass)" }} />
                <span className="font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--accent-brass)" }}>
                  /beings · {counts.beings_directory_total ?? 340} records · 5 tabs
                </span>
              </div>
              <h3 className="font-display text-2xl font-semibold leading-snug">
                Beings, Masters, NHI &amp; Sessions Encyclopedia
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                {counts.channeled_beings ?? 63} channeled beings · {counts.ascended_masters_angels ?? 64} ascended
                masters, angels &amp; deities · {counts.nhi_species_civilizations ?? 56} NHI species &amp;
                civilizations · {counts.people ?? 99} channelers &amp; researchers · {counts.landmark_sessions ?? 58} landmark
                sessions — every record source-cited with caveats.
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: "var(--accent-brass)" }}>
                Browse the encyclopedia <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </section>

        {/* ── 9 CORE QUESTIONS ATLAS ────────────────────────────────────── */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div
                className="font-mono-code text-[11px] uppercase tracking-[0.16em] mb-1.5"
                style={{ color: "var(--accent-brass)" }}
              >
                Comparative Synthesis Atlas
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                Nine Core Questions Across Traditions
              </h2>
            </div>
            <Link
              to="/questions"
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              style={{ color: "var(--accent-brass)" }}
            >
              Read all {counts.essays} synthesis essays
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summary.core_questions.map((q, idx) => (
              <Link
                key={q.id}
                to={`/questions/${q.essay_slug}`}
                className="archive-card archive-card-interactive p-5 flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-code text-xs font-semibold"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      Q{String(idx + 1).padStart(2, "0")}
                    </span>
                    <ConvergenceBadge tier={q.dominant_tier} compact />
                  </div>
                  <h3
                    className="font-display text-2xl font-semibold leading-snug group-hover:underline decoration-1 underline-offset-4"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    {q.label}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                    {q.question}
                  </p>
                </div>

                <div
                  className="flex items-center justify-between border-t pt-3 font-mono-code text-[11px]"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--ink-muted)" }}
                >
                  <span>
                    {q.source_count} sources · {q.claim_count} claims · {q.cluster_count} clusters
                  </span>
                  <span style={{ color: "var(--accent-brass)" }}>{q.reading_time_minutes}m →</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Bonus Essay #10 Callout */}
          <div
            className="mt-4 rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface-subtle)",
            }}
          >
            <div className="flex items-start gap-3">
              <Compass className="h-5 w-5 mt-0.5 shrink-0" style={{ color: "var(--accent-brass)" }} />
              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--accent-brass)" }}>
                  Essay #10 · Deep Cartography
                </div>
                <div className="font-display text-xl font-semibold" style={{ color: "var(--ink-primary)" }}>
                  Recursive Rabbit Holes &amp; Frontier Leads ({counts.rabbit_holes} Grouped Clusters + {counts.deep_dives} Level-5 Deep Dives)
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/questions/recursive-rabbit-holes"
                className="rounded-md border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                Read Essay #10
              </Link>
              <Link
                to="/rabbit-holes"
                className="rounded-md border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-secondary)",
                }}
              >
                Open Explorer →
              </Link>
            </div>
          </div>

          {/* Future Scenarios Observatory & Essays #11-#12 Highlight Card */}
          <div
            className="mt-4 rounded-xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <div
              className="absolute top-0 inset-x-0 h-[2px]"
              style={{ backgroundColor: "var(--accent-celadon)" }}
            />
            <div className="flex items-start gap-3.5 max-w-2xl">
              <Telescope
                className="h-5 w-5 mt-1 shrink-0"
                style={{ color: "var(--accent-celadon)" }}
              />
              <div className="space-y-1">
                <div
                  className="font-mono-code text-[10px] uppercase tracking-widest"
                  style={{ color: "var(--accent-celadon)" }}
                >
                  Future Scenarios Observatory · {counts.future_scenarios ?? 8} Structured Forecasts · Essays #11 &amp; #12
                </div>
                <div
                  className="font-display text-2xl font-semibold leading-snug"
                  style={{ color: "var(--ink-primary)" }}
                >
                  AI Singularity, Banking/Crypto, Simulation, 4D Ascension &amp; UAP Disclosure
                </div>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                  Compare esoteric prophecies and fringe timelines side-by-side against scientific and
                  economic baselines, plausibility ratings, and empirical signposts to watch.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/future"
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all hover:brightness-110"
                style={{
                  backgroundColor: "var(--accent-celadon)",
                  color: "#0B0D12",
                }}
              >
                Open Future Observatory
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/questions/future-scenarios-and-forecasts"
                className="rounded-md border px-3 py-2 text-xs font-medium"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--accent-brass-soft)",
                  color: "var(--accent-brass)",
                }}
              >
                Essay #11
              </Link>
              <Link
                to="/questions/good-evil-angels-lucifer-conspirituality"
                className="rounded-md border px-3 py-2 text-xs font-medium"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-secondary)",
                }}
              >
                Essay #12
              </Link>
            </div>
          </div>
        </section>

        {/* ── 15 MACRO-DOMAINS PORTAL ───────────────────────────────────── */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div
                className="font-mono-code text-[11px] uppercase tracking-[0.16em] mb-1.5"
                style={{ color: "var(--accent-brass)" }}
              >
                Corpus Architecture
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                Fifteen Research Macro-Domains
              </h2>
            </div>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              style={{ color: "var(--accent-brass)" }}
            >
              Filter full catalog ({counts.level2_subjects} Level-2 subjects)
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {summary.domains.map((d) => (
              <Link
                key={d.domain_id}
                to={`/catalog?domain=${d.domain_id}`}
                className="archive-card archive-card-interactive p-5 flex flex-col justify-between gap-4 relative overflow-hidden"
              >
                <div
                  className="absolute top-0 inset-x-0 h-[2px]"
                  style={{ backgroundColor: d.accent }}
                />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-code text-[11px] uppercase tracking-wider"
                      style={{ color: d.accent }}
                    >
                      {d.domain_id}
                    </span>
                    <span
                      className="font-mono-code text-xs font-semibold"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      {d.source_count} src
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold leading-snug">
                    {d.short_name}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                    {d.description}
                  </p>
                </div>

                <div
                  className="grid grid-cols-3 gap-2 border-t pt-3 font-mono-code text-[10px]"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--ink-muted)" }}
                >
                  <div>
                    <div className="text-xs font-semibold" style={{ color: "var(--ink-primary)" }}>
                      {d.s_tier_count}
                    </div>
                    Tier-S
                  </div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: "var(--ink-primary)" }}>
                      {d.claim_count}
                    </div>
                    Claims
                  </div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: "var(--ink-primary)" }}>
                      {d.verified_url_count}
                    </div>
                    Verified
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── CONVERGENCE VS CONTRADICTION SNAPSHOT ─────────────────────── */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div
                className="font-mono-code text-[11px] uppercase tracking-[0.16em] mb-1.5"
                style={{ color: "var(--accent-brass)" }}
              >
                4-Tier Epistemic Scoring · {counts.convergence_claims_covered} Claims Mapped
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                Where Traditions Converge — and Where They Collide
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setClusterTab(1)}
                className="rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors"
                style={{
                  borderColor:
                    clusterTab === 1 ? "var(--accent-celadon)" : "var(--border-hairline)",
                  backgroundColor:
                    clusterTab === 1 ? "var(--accent-celadon-soft)" : "var(--bg-surface)",
                  color:
                    clusterTab === 1 ? "var(--accent-celadon)" : "var(--ink-secondary)",
                }}
              >
                Tier 1 · High Convergence ({summary.convergence_tiers.tier_1})
              </button>
              <button
                type="button"
                onClick={() => setClusterTab(4)}
                className="rounded-lg border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors"
                style={{
                  borderColor:
                    clusterTab === 4 ? "var(--accent-terracotta)" : "var(--border-hairline)",
                  backgroundColor:
                    clusterTab === 4 ? "var(--accent-terracotta-soft)" : "var(--bg-surface)",
                  color:
                    clusterTab === 4 ? "var(--accent-terracotta)" : "var(--ink-secondary)",
                }}
              >
                Tier 4 · Sharp Contradiction ({summary.convergence_tiers.tier_4})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleClusters.map((cluster) => {
              const total = cluster.supporting_count + cluster.contradicting_count || 1;
              const supPct = Math.round((cluster.supporting_count / total) * 100);
              return (
                <Link
                  key={cluster.id}
                  to={`/convergence?cluster=${encodeURIComponent(cluster.id)}`}
                  className="archive-card archive-card-interactive p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <ConvergenceBadge tier={cluster.tier} />
                      <span className="font-mono-code text-[11px]" style={{ color: "var(--ink-muted)" }}>
                        {cluster.source_count} sources · {cluster.domains_represented.length} domains
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold leading-snug">
                      {cluster.title}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                      {cluster.summary}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {/* Supporting vs Contradicting bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between font-mono-code text-[10px]" style={{ color: "var(--ink-muted)" }}>
                        <span style={{ color: "var(--accent-celadon)" }}>
                          {cluster.supporting_count} supporting
                        </span>
                        <span style={{ color: "var(--accent-terracotta)" }}>
                          {cluster.contradicting_count} contesting
                        </span>
                      </div>
                      <div
                        className="h-1.5 w-full rounded-full overflow-hidden flex"
                        style={{ backgroundColor: "var(--bg-surface-elevated)" }}
                      >
                        <div
                          style={{
                            width: `${supPct}%`,
                            backgroundColor: "var(--accent-celadon)",
                          }}
                        />
                        <div
                          style={{
                            width: `${100 - supPct}%`,
                            backgroundColor: "var(--accent-terracotta)",
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {cluster.domains_represented.slice(0, 5).map((d) => (
                        <DomainPill key={d} domainId={d} />
                      ))}
                      {cluster.domains_represented.length > 5 && (
                        <span className="font-mono-code text-[10px] self-center px-1" style={{ color: "var(--ink-muted)" }}>
                          +{cluster.domains_represented.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-4 text-right">
            <Link
              to="/convergence"
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              style={{ color: "var(--accent-brass)" }}
            >
              Inspect full {counts.convergence_clusters}-cluster Convergence Matrix
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* ── CROSS-DOMAIN ENTITY HOTSPOTS ──────────────────────────────── */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div
                className="font-mono-code text-[11px] uppercase tracking-[0.16em] mb-1.5"
                style={{ color: "var(--accent-celestial)" }}
              >
                Cross-Tradition Hubs
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                Highest-Connectivity Entities &amp; Concepts
              </h2>
            </div>
            <Link
              to="/entities"
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              style={{ color: "var(--accent-brass)" }}
            >
              Browse all {counts.entities} entities
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {summary.top_entities.map((ent) => (
              <button
                key={ent.id}
                type="button"
                onClick={() => openEntity(ent.id)}
                className="archive-card archive-card-interactive p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-code text-[10px] uppercase tracking-wider"
                      style={{ color: "var(--accent-celestial)" }}
                    >
                      {ent.entity_type.replace(/_/g, " ")}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-mono-code text-[10px] font-semibold"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      <Sparkles className="h-3 w-3" />
                      {ent.domains.length} domains
                    </span>
                  </div>
                  <div className="font-display text-xl font-semibold" style={{ color: "var(--ink-primary)" }}>
                    {ent.name}
                  </div>
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: "var(--ink-secondary)" }}>
                    {ent.brief_description}
                  </p>
                </div>
                <div
                  className="flex items-center justify-between border-t pt-2.5 font-mono-code text-[10px]"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--ink-muted)" }}
                >
                  <span>{ent.source_count} sources · {ent.claim_count} claims</span>
                  <span style={{ color: "var(--accent-brass)" }}>Open Dossier →</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ── COMPARATIVE TOOLS & METHODOLOGY ───────────────────────────── */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Editorial Neutrality & Convergence Rubric */}
          <div className="lg:col-span-7 archive-card p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--accent-brass)" }}>
              <Scale className="h-4 w-4" />
              Editorial Mandate · Attribution Over Assertion
            </div>
            <h2 className="font-display text-3xl font-semibold leading-tight">
              Comparative Rigor Without Dogma or Credulity
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
              Every claim in this archive is explicitly attributed to its originating text,
              channeling transcript, FOIA document, clinical study, or academic critique—and
              scored transparently on a four-tier comparative rubric rather than presented as
              settled metaphysical truth. Mainstream geology, astrophysics, philology, and
              neurobiology baselines sit side by side with esoteric and experiential corpora.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {([1, 2, 3, 4] as ConvergenceTier[]).map((tier) => {
                const meta = CONVERGENCE_TIER_META[tier];
                const countKey = `tier_${tier}` as const;
                return (
                  <div
                    key={tier}
                    className="rounded-lg border p-3 space-y-1.5"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-surface-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ConvergenceBadge tier={tier} compact />
                      <span className="font-mono-code text-xs font-semibold" style={{ color: "var(--ink-primary)" }}>
                        {summary.convergence_tiers[countKey]} clusters
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                      {meta.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Epistemic Categories & Book Blueprints */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="archive-card p-6 space-y-4 flex-1">
              <div className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest" style={{ color: "var(--accent-celadon)" }}>
                <Layers className="h-4 w-4" />
                Epistemic Source Breakdown ({counts.sources})
              </div>
              <div className="space-y-2">
                {summary.epistemic_categories.slice(0, 7).map((cat) => {
                  const pct = Math.max(4, Math.round((cat.count / counts.sources) * 100));
                  return (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span style={{ color: "var(--ink-secondary)" }}>{cat.label}</span>
                        <span className="font-mono-code" style={{ color: "var(--ink-primary)" }}>
                          {cat.count}
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: "var(--bg-surface-elevated)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: "var(--accent-brass)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <Link
              to="/books"
              className="archive-card archive-card-interactive p-5 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest" style={{ color: "var(--accent-brass)" }}>
                  <BookMarked className="h-3.5 w-3.5" />
                  5-Volume Editorial Blueprints
                </div>
                <div className="font-display text-2xl font-semibold">
                  {counts.books} Books · {counts.chapters} Chapters
                </div>
                <div className="text-xs" style={{ color: "var(--ink-secondary)" }}>
                  Read full structured outlines &amp; download complete Markdown editions.
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" style={{ color: "var(--accent-brass)" }} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
