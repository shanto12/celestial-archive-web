import { Link } from "react-router-dom";
import { useData } from "../context/DataContext";

export function Footer() {
  const { summary } = useData();
  const c = summary?.counts;

  return (
    <footer
      className="border-t mt-20"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--bg-surface-subtle)",
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <div className="font-display text-2xl font-semibold" style={{ color: "var(--ink-primary)" }}>
              The Comparative Observatory
            </div>
            <p className="text-sm leading-relaxed max-w-md" style={{ color: "var(--ink-secondary)" }}>
              An open, neutral comparative encyclopedia and interactive knowledge graph
              documenting channeled corpora, remote-viewing archives, official UAP records,
              ancient cosmogonies, esoteric treatises, clinical NDE literature, and modern
              consciousness theory alongside mainstream scientific baselines.
            </p>
            <p className="font-mono-code text-[11px]" style={{ color: "var(--ink-muted)" }}>
              Attribution over assertion · Primary sources linked where verified
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div
              className="font-mono-code text-[11px] uppercase tracking-widest"
              style={{ color: "var(--accent-brass)" }}
            >
              Explorers
            </div>
            <ul className="space-y-1.5 text-sm" style={{ color: "var(--ink-secondary)" }}>
              <li><Link to="/catalog" className="hover:underline">Master Source Catalog ({c?.sources ?? 2151})</Link></li>
              <li><Link to="/entities" className="hover:underline">Entity Encyclopedia ({c?.entities ?? 747})</Link></li>
              <li><Link to="/graph" className="hover:underline">Knowledge Graph ({c?.graph_nodes ?? 3912} nodes)</Link></li>
              <li><Link to="/convergence" className="hover:underline">Convergence Matrix ({c?.convergence_clusters ?? 56} clusters)</Link></li>
              <li><Link to="/cosmology" className="hover:underline">Cosmology Strata ({c?.cosmology_models ?? 57} models)</Link></li>
              <li><Link to="/timeline" className="hover:underline">Deep-Time Timeline ({c?.timeline_events ?? 286} events)</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <div
              className="font-mono-code text-[11px] uppercase tracking-widest"
              style={{ color: "var(--accent-brass)" }}
            >
              Synthesis &amp; Research
            </div>
            <ul className="space-y-1.5 text-sm" style={{ color: "var(--ink-secondary)" }}>
              <li><Link to="/synthesis" className="hover:underline font-medium" style={{ color: "var(--accent-brass)" }}>Grand Synthesis ({c?.synthesis_answers ?? 10} Corpus Answers)</Link></li>
              <li><Link to="/explorations" className="hover:underline font-medium" style={{ color: "var(--accent-celestial)" }}>Emergent Topics ({c?.exploratory_topics ?? 32} self-discovered dossiers)</Link></li>
              <li><Link to="/beings" className="hover:underline font-medium" style={{ color: "var(--accent-celestial)" }}>Beings, Masters &amp; Sessions Encyclopedia ({c?.beings_directory_total ?? 340} records)</Link></li>
              <li><Link to="/future" className="hover:underline">Future Scenarios Observatory ({c?.future_scenarios ?? 8} forecasts)</Link></li>
              <li><Link to="/registry" className="hover:underline">Master Registry &amp; Data Export ({(c?.registry_items ?? 4890).toLocaleString()} items)</Link></li>
              <li><Link to="/questions" className="hover:underline">Comparative Synthesis Essays ({c?.essays ?? 13})</Link></li>
              <li><Link to="/rabbit-holes" className="hover:underline">Rabbit Holes &amp; Deep Dives ({(c?.rabbit_holes ?? 215) + (c?.deep_dives ?? 99)})</Link></li>
              <li><Link to="/books" className="hover:underline">5-Volume Book Blueprints ({c?.chapters ?? 57} chapters)</Link></li>
            </ul>
            <div
              className="pt-3 font-mono-code text-[11px]"
              style={{ color: "var(--ink-muted)" }}
            >
              Corpus snapshot · {c?.claims ?? 834} extracted claims ·{" "}
              {c?.graph_edges?.toLocaleString() ?? "15,756"} graph edges ·{" "}
              {c?.verified_urls ?? 905} verified URLs
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
