import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  LayoutList,
  Rows3,
  Search,
  X,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { LoadingState } from "../../components/LoadingState";
import { DomainPill } from "../../components/DomainPill";
import { CitationChip, EntityChip } from "../../components/CitationChip";
import {
  DOMAIN_ACCENTS,
  DOMAIN_SHORT_LABELS,
  type DomainId,
  type TimelineEvent,
} from "../../types/data";
import { EventDetailPanel } from "./EventDetailPanel";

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

type DensityMode = "expanded" | "compact";

export function TimelinePage() {
  const { timeline, loadTimeline, loadCatalog, loadEntities } = useData();

  const [selectedEra, setSelectedEra] = useState<string | "all">("all");
  const [activeDomains, setActiveDomains] = useState<Set<DomainId>>(
    () => new Set(ALL_DOMAINS)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [density, setDensity] = useState<DensityMode>("expanded");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  useEffect(() => {
    void loadTimeline();
    void loadCatalog();
    void loadEntities();
  }, [loadTimeline, loadCatalog, loadEntities]);

  const toggleDomain = (d: DomainId) => {
    setActiveDomains((prev) => {
      const next = new Set(prev);
      if (next.has(d)) {
        if (next.size === 1) return new Set(ALL_DOMAINS);
        next.delete(d);
      } else {
        next.add(d);
      }
      return next;
    });
  };

  const soloDomain = (d: DomainId) => {
    setActiveDomains((prev) =>
      prev.size === 1 && prev.has(d) ? new Set(ALL_DOMAINS) : new Set([d])
    );
  };

  const filteredEvents = useMemo(() => {
    if (!timeline) return [] as TimelineEvent[];
    const q = searchQuery.trim().toLowerCase();
    return timeline.events.filter((ev) => {
      if (selectedEra !== "all" && ev.era_bucket !== selectedEra) return false;
      if (!activeDomains.has(ev.domain_id)) return false;
      if (q) {
        const hay = [ev.title, ev.description, ev.date_label, ev.tradition]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [timeline, selectedEra, activeDomains, searchQuery]);

  const groupedByEra = useMemo(() => {
    if (!timeline) return [];
    return timeline.eras
      .filter((era) => selectedEra === "all" || era.era_bucket === selectedEra)
      .map((era) => ({
        era,
        events: filteredEvents.filter((ev) => ev.era_bucket === era.era_bucket),
      }))
      .filter((group) => group.events.length > 0);
  }, [timeline, filteredEvents, selectedEra]);

  const selectedIndex = useMemo(() => {
    if (!selectedEventId) return -1;
    return filteredEvents.findIndex((e) => e.id === selectedEventId);
  }, [filteredEvents, selectedEventId]);

  const selectedEvent = selectedIndex >= 0 ? filteredEvents[selectedIndex] : null;
  const selectedEraMeta =
    selectedEvent && timeline
      ? timeline.eras.find((er) => er.era_bucket === selectedEvent.era_bucket)
      : undefined;

  const hasFilters =
    selectedEra !== "all" ||
    activeDomains.size !== ALL_DOMAINS.length ||
    searchQuery.trim().length > 0;

  if (!timeline) {
    return <LoadingState label="Loading 138 deep-time comparative timeline events…" />;
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-7">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <div
            className="flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-widest"
            style={{ color: "var(--accent-brass)" }}
          >
            <Clock className="h-3.5 w-3.5" />
            Multi-Track Comparative Chronology
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
            Deep-Time Comparative Timeline
          </h1>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
            <strong className="font-mono-code tabular-nums" style={{ color: "var(--ink-primary)" }}>
              {timeline.stats.total_events}
            </strong>{" "}
            attributed events spanning{" "}
            <strong className="font-mono-code tabular-nums" style={{ color: "var(--ink-primary)" }}>
              {timeline.stats.eras_covered}
            </strong>{" "}
            era buckets—from primordial emanations and antediluvian myths to declassified modern records and projected future horizons.
          </p>
        </div>

        {/* Density Toggle */}
        <div
          className="inline-flex self-start lg:self-auto rounded-lg border p-1"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <button
            type="button"
            onClick={() => setDensity("expanded")}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor:
                density === "expanded" ? "var(--accent-brass-soft)" : "transparent",
              color:
                density === "expanded" ? "var(--accent-brass)" : "var(--ink-secondary)",
            }}
          >
            <LayoutList className="h-3.5 w-3.5" />
            Expanded
          </button>
          <button
            type="button"
            onClick={() => setDensity("compact")}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor:
                density === "compact" ? "var(--accent-brass-soft)" : "transparent",
              color:
                density === "compact" ? "var(--accent-brass)" : "var(--ink-secondary)",
            }}
          >
            <Rows3 className="h-3.5 w-3.5" />
            Compact
          </button>
        </div>
      </header>

      {/* Era Bucket Distribution & Jump Strip */}
      <section className="archive-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span
            className="font-mono-code text-[10px] uppercase tracking-widest"
            style={{ color: "var(--accent-brass)" }}
          >
            Era Buckets · Click to filter or jump
          </span>
          {selectedEra !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedEra("all")}
              className="font-mono-code text-[10px] cursor-pointer underline"
              style={{ color: "var(--accent-brass)" }}
            >
              Show all 7 eras
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {timeline.eras.map((era) => {
            const active = selectedEra === era.era_bucket;
            const sharePct = (era.event_count / timeline.stats.total_events) * 100;
            return (
              <button
                key={era.era_bucket}
                type="button"
                onClick={() =>
                  setSelectedEra((prev) =>
                    prev === era.era_bucket ? "all" : era.era_bucket
                  )
                }
                className="rounded-lg border p-2.5 text-left cursor-pointer transition-all hover:border-[var(--border-strong)]"
                style={{
                  borderColor: active ? "var(--accent-brass)" : "var(--border-hairline)",
                  backgroundColor: active
                    ? "var(--accent-brass-soft)"
                    : "var(--bg-surface-subtle)",
                }}
              >
                <div className="flex items-center justify-between gap-1 font-mono-code text-[10px]">
                  <span style={{ color: active ? "var(--accent-brass)" : "var(--ink-muted)" }}>
                    Era {era.era_rank + 1}
                  </span>
                  <span className="tabular-nums font-semibold">{era.event_count}</span>
                </div>
                <div className="mt-1 text-[11px] font-medium leading-tight line-clamp-2 min-h-[28px]">
                  {era.label.split("&")[0].trim()}
                </div>
                <div
                  className="mt-2 h-1 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--border-subtle)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(8, sharePct * 1.4)}%`,
                      backgroundColor: active ? "var(--accent-brass)" : "var(--accent-celadon)",
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Domain Tracks Toolbar */}
      <section className="archive-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events, dates, traditions (e.g., Atlantis, Roswell, 1983, Göbekli)…"
              className="w-full rounded-lg border py-2 pl-9 pr-8 text-sm outline-none focus:border-[var(--accent-brass)]"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-canvas)",
                color: "var(--ink-primary)",
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: "var(--ink-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            <span className="font-mono-code tabular-nums" style={{ color: "var(--ink-muted)" }}>
              {filteredEvents.length} of {timeline.stats.total_events} events
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEra("all");
                  setActiveDomains(new Set(ALL_DOMAINS));
                  setSearchQuery("");
                }}
                className="font-medium cursor-pointer underline"
                style={{ color: "var(--accent-brass)" }}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ALL_DOMAINS.map((d) => {
            const active = activeDomains.has(d);
            const accent = DOMAIN_ACCENTS[d];
            const count = timeline.stats.counts_by_domain[d] ?? 0;
            return (
              <button
                key={d}
                type="button"
                onClick={() => toggleDomain(d)}
                onDoubleClick={() => soloDomain(d)}
                title="Click to toggle track · Double-click to solo"
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-opacity"
                style={{
                  borderColor: active ? accent : "var(--border-subtle)",
                  backgroundColor: active
                    ? `color-mix(in srgb, ${accent} 13%, transparent)`
                    : "transparent",
                  color: active ? "var(--ink-primary)" : "var(--ink-muted)",
                  opacity: active ? 1 : 0.5,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: accent }}
                />
                {DOMAIN_SHORT_LABELS[d]}
                <span className="font-mono-code text-[9px] opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Chronological Observatory Spine */}
      <section className="space-y-10">
        {groupedByEra.length === 0 ? (
          <div className="archive-card py-16 text-center space-y-2">
            <p className="font-display text-2xl">No events match your filters</p>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              Re-enable a domain track or clear your search query.
            </p>
          </div>
        ) : (
          groupedByEra.map(({ era, events }) => (
            <div key={era.era_bucket} id={`era-${era.era_bucket}`} className="space-y-4">
              {/* Era Banner Header */}
              <div
                className="sticky top-16 z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2 rounded-lg border px-4 py-3 backdrop-blur-md"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
                }}
              >
                <div>
                  <div
                    className="font-mono-code text-[10px] uppercase tracking-widest"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    Era 0{era.era_rank + 1} · {era.era_bucket}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
                    {era.label}
                  </h2>
                  <p className="text-xs mt-0.5 max-w-3xl" style={{ color: "var(--ink-muted)" }}>
                    {era.description}
                  </p>
                </div>
                <span
                  className="shrink-0 font-mono-code text-xs tabular-nums"
                  style={{ color: "var(--accent-brass)" }}
                >
                  {events.length} event{events.length !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Vertical Spine & Event Rows */}
              <div className="relative pl-6 sm:pl-9">
                {/* Brass hairline vertical spine */}
                <div
                  aria-hidden="true"
                  className="absolute left-2.5 sm:left-3.5 top-2 bottom-2 w-px"
                  style={{
                    background:
                      "linear-gradient(180deg, var(--border-strong), var(--border-hairline) 85%, transparent)",
                  }}
                />

                <div className={density === "compact" ? "space-y-1.5" : "space-y-3"}>
                  {events.map((ev) => {
                    const accent = DOMAIN_ACCENTS[ev.domain_id] || "#C9A45C";
                    const isSelected = selectedEventId === ev.id;

                    return (
                      <div key={ev.id} className="relative">
                        {/* Domain dot marker on spine */}
                        <span
                          aria-hidden="true"
                          className="absolute -left-[19px] sm:-left-[27px] h-2.5 w-2.5 rounded-full border-2"
                          style={{
                            top: density === "compact" ? "13px" : "18px",
                            backgroundColor: accent,
                            borderColor: "var(--bg-canvas)",
                            boxShadow: isSelected ? `0 0 0 3px ${accent}55` : undefined,
                          }}
                        />

                        {density === "compact" ? (
                          <button
                            type="button"
                            onClick={() => setSelectedEventId(ev.id)}
                            className="w-full rounded-lg border px-3.5 py-2 text-left cursor-pointer transition-colors hover:border-[var(--border-strong)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
                            style={{
                              borderColor: isSelected
                                ? accent
                                : "var(--border-hairline)",
                              backgroundColor: isSelected
                                ? `color-mix(in srgb, ${accent} 10%, var(--bg-surface))`
                                : "var(--bg-surface)",
                            }}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-32 shrink-0 font-mono-code text-[11px] truncate"
                                style={{ color: "var(--accent-brass)" }}
                              >
                                {ev.date_label}
                              </span>
                              <span className="text-sm font-medium truncate">
                                {ev.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="hidden md:inline text-[11px] truncate max-w-[160px]"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                {ev.tradition}
                              </span>
                              <DomainPill domainId={ev.domain_id} />
                            </div>
                          </button>
                        ) : (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedEventId(ev.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setSelectedEventId(ev.id);
                              }
                            }}
                            className="archive-card archive-card-interactive p-4 cursor-pointer space-y-2.5"
                            style={{
                              borderColor: isSelected ? accent : undefined,
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="rounded border px-2 py-0.5 font-mono-code text-[11px] font-medium"
                                  style={{
                                    borderColor: "var(--border-strong)",
                                    backgroundColor: "var(--accent-brass-soft)",
                                    color: "var(--accent-brass)",
                                  }}
                                >
                                  {ev.date_label}
                                </span>
                                <DomainPill domainId={ev.domain_id} />
                                <span
                                  className="text-xs"
                                  style={{ color: "var(--ink-muted)" }}
                                >
                                  {ev.tradition}
                                </span>
                              </div>
                              <span
                                className="font-mono-code text-[10px]"
                                style={{ color: "var(--ink-muted)" }}
                              >
                                {ev.id}
                              </span>
                            </div>

                            <h3 className="font-display text-xl sm:text-2xl font-semibold leading-snug">
                              {ev.title}
                            </h3>
                            <p
                              className="text-xs sm:text-sm leading-relaxed"
                              style={{ color: "var(--ink-secondary)" }}
                            >
                              {ev.description}
                            </p>

                            {(ev.source_ids.length > 0 || ev.entity_ids.length > 0) && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {ev.source_ids.slice(0, 3).map((sid) => (
                                  <CitationChip key={sid} sourceId={sid} />
                                ))}
                                {ev.entity_ids.slice(0, 2).map((eid) => (
                                  <EntityChip key={eid} entityId={eid} />
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Event Detail Slide-Out Panel */}
      {selectedEvent && (
        <EventDetailPanel
          event={selectedEvent}
          era={selectedEraMeta}
          hasPrev={selectedIndex > 0}
          hasNext={selectedIndex < filteredEvents.length - 1}
          onPrev={() => {
            if (selectedIndex > 0) {
              setSelectedEventId(filteredEvents[selectedIndex - 1].id);
            }
          }}
          onNext={() => {
            if (selectedIndex < filteredEvents.length - 1) {
              setSelectedEventId(filteredEvents[selectedIndex + 1].id);
            }
          }}
          onClose={() => setSelectedEventId(null)}
        />
      )}
    </div>
  );
}

export default TimelinePage;
