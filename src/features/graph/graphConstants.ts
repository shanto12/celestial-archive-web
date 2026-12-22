import {
  DOMAIN_ACCENTS,
  type DomainId,
  type GraphEdgeType,
  type GraphNode,
  type GraphNodeType,
} from "../../types/data";

export const ALL_DOMAINS: DomainId[] = [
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

export const ALL_NODE_TYPES: GraphNodeType[] = [
  "domain",
  "core_question",
  "cosmology_model",
  "source",
  "entity",
  "claim",
  "deep_dive",
];

export const ALL_EDGE_TYPES: GraphEdgeType[] = [
  "agrees_with",
  "contradicts",
  "parallels",
  "cross_references",
  "mentions",
  "belongs_to",
];

export const SEMANTIC_EDGE_TYPES: GraphEdgeType[] = [
  "agrees_with",
  "contradicts",
  "parallels",
  "cross_references",
];

export const NODE_TYPE_META: Record<
  GraphNodeType,
  { label: string; short: string; shape: string }
> = {
  domain: { label: "Macro-Domain", short: "Domain", shape: "Ringed Star" },
  core_question: { label: "Core Question", short: "Question", shape: "Diamond" },
  cosmology_model: { label: "Cosmology Model", short: "Cosmology", shape: "Hexagon" },
  source: { label: "Primary Source", short: "Source", shape: "Circle" },
  entity: { label: "Entity / Construct", short: "Entity", shape: "Square" },
  claim: { label: "Atomic Claim", short: "Claim", shape: "Dot" },
  deep_dive: { label: "Deep Dive", short: "Deep Dive", shape: "Triangle" },
};

export const EDGE_TYPE_META: Record<
  GraphEdgeType,
  { label: string; color: string; dashed: boolean; semantic: boolean }
> = {
  agrees_with: {
    label: "Agrees With",
    color: "#5FA8A3",
    dashed: false,
    semantic: true,
  },
  contradicts: {
    label: "Contradicts",
    color: "#C96A5B",
    dashed: true,
    semantic: true,
  },
  parallels: {
    label: "Parallels",
    color: "#C9A45C",
    dashed: false,
    semantic: true,
  },
  cross_references: {
    label: "Cross-References",
    color: "#7E93C9",
    dashed: false,
    semantic: true,
  },
  mentions: {
    label: "Mentions",
    color: "#8D867A",
    dashed: false,
    semantic: false,
  },
  belongs_to: {
    label: "Belongs To",
    color: "#6C675E",
    dashed: false,
    semantic: false,
  },
};

export interface ThemeCanvasPalette {
  bgCanvas: string;
  bgSurface: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  accentBrass: string;
  accentCeladon: string;
  accentTerracotta: string;
  accentCelestial: string;
  gridDot: string;
  labelBg: string;
  mentionsEdge: string;
  belongsEdge: string;
  isLight: boolean;
}

export function readThemePalette(): ThemeCanvasPalette {
  if (typeof window === "undefined") {
    return {
      bgCanvas: "#0B0D12",
      bgSurface: "#131720",
      inkPrimary: "#E8E1D3",
      inkSecondary: "#B4AB9B",
      inkMuted: "#7C776D",
      accentBrass: "#C9A45C",
      accentCeladon: "#5FA8A3",
      accentTerracotta: "#C96A5B",
      accentCelestial: "#7E93C9",
      gridDot: "rgba(201,164,92,0.08)",
      labelBg: "rgba(11,13,18,0.82)",
      mentionsEdge: "rgba(180,171,155,0.22)",
      belongsEdge: "rgba(140,134,122,0.16)",
      isLight: false,
    };
  }
  const styles = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  const isLight =
    document.documentElement.getAttribute("data-theme") === "light";

  return {
    bgCanvas: get("--bg-canvas", isLight ? "#F6F1E7" : "#0B0D12"),
    bgSurface: get("--bg-surface", isLight ? "#FDFBF7" : "#131720"),
    inkPrimary: get("--ink-primary", isLight ? "#1C1A16" : "#E8E1D3"),
    inkSecondary: get("--ink-secondary", isLight ? "#534D43" : "#B4AB9B"),
    inkMuted: get("--ink-muted", isLight ? "#7B7468" : "#7C776D"),
    accentBrass: get("--accent-brass", isLight ? "#8C6A2A" : "#C9A45C"),
    accentCeladon: get("--accent-celadon", isLight ? "#2D7A75" : "#5FA8A3"),
    accentTerracotta: get("--accent-terracotta", isLight ? "#A84637" : "#C96A5B"),
    accentCelestial: get("--accent-celestial", isLight ? "#4A629E" : "#7E93C9"),
    gridDot: isLight ? "rgba(140,106,42,0.12)" : "rgba(201,164,92,0.08)",
    labelBg: isLight ? "rgba(246,241,231,0.88)" : "rgba(11,13,18,0.82)",
    mentionsEdge: isLight ? "rgba(83,77,67,0.20)" : "rgba(180,171,155,0.22)",
    belongsEdge: isLight ? "rgba(83,77,67,0.14)" : "rgba(140,134,122,0.16)",
    isLight,
  };
}

export function getEdgeStrokeColor(
  type: GraphEdgeType,
  palette: ThemeCanvasPalette
): string {
  switch (type) {
    case "agrees_with":
      return palette.accentCeladon;
    case "contradicts":
      return palette.accentTerracotta;
    case "parallels":
      return palette.accentBrass;
    case "cross_references":
      return palette.accentCelestial;
    case "mentions":
      return palette.mentionsEdge;
    case "belongs_to":
      return palette.belongsEdge;
  }
}

export function getNodeColor(
  node: GraphNode,
  palette: ThemeCanvasPalette
): string {
  if (node.domain_id === "cross-domain") {
    return palette.accentBrass;
  }
  return DOMAIN_ACCENTS[node.domain_id] || palette.accentBrass;
}

export function getNodeRadius(node: GraphNode): number {
  const degBoost = Math.min(8, Math.sqrt(Math.max(1, node.degree)) * 0.72);
  switch (node.type) {
    case "domain":
      return 15 + Math.min(4, degBoost * 0.35);
    case "core_question":
      return 12 + Math.min(4, degBoost * 0.35);
    case "cosmology_model":
      return 8.5 + degBoost * 0.4;
    case "entity":
      return 5.5 + degBoost * 0.65;
    case "source":
      return 4.8 + degBoost * 0.52;
    case "deep_dive":
      return 6 + degBoost * 0.35;
    case "claim":
      return 3.4 + degBoost * 0.32;
  }
}
