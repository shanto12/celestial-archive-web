import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import {
  Filter,
  Focus,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useData } from "../../context/DataContext";
import { LoadingState } from "../../components/LoadingState";
import {
  DOMAIN_ACCENTS,
  DOMAIN_SHORT_LABELS,
  type DomainId,
  type GraphEdge,
  type GraphEdgeType,
  type GraphNode,
  type GraphNodeType,
} from "../../types/data";
import {
  ALL_DOMAINS,
  ALL_EDGE_TYPES,
  ALL_NODE_TYPES,
  EDGE_TYPE_META,
  NODE_TYPE_META,
  SEMANTIC_EDGE_TYPES,
  getEdgeStrokeColor,
  getNodeColor,
  getNodeRadius,
  readThemePalette,
  type ThemeCanvasPalette,
} from "./graphConstants";
import { GraphInspector } from "./GraphInspector";

type GraphScope = "featured" | "entities" | "full";

interface SimNode extends GraphNode, SimulationNodeDatum {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface SimLink extends SimulationLinkDatum<SimNode> {
  raw: GraphEdge;
  source: SimNode;
  target: SimNode;
}

interface Camera {
  x: number;
  y: number;
  k: number;
}

function drawNodeShape(
  ctx: CanvasRenderingContext2D,
  node: SimNode,
  x: number,
  y: number,
  r: number
) {
  ctx.beginPath();
  switch (node.type) {
    case "core_question": {
      // Rotated diamond
      ctx.moveTo(x, y - r * 1.2);
      ctx.lineTo(x + r * 1.05, y);
      ctx.lineTo(x, y + r * 1.2);
      ctx.lineTo(x - r * 1.05, y);
      ctx.closePath();
      break;
    }
    case "cosmology_model": {
      // Hexagon
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + Math.cos(a) * r * 1.1;
        const py = y + Math.sin(a) * r * 1.1;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case "entity": {
      // Rounded square
      const s = r * 0.92;
      const cr = Math.min(3, s * 0.35);
      ctx.roundRect(x - s, y - s, s * 2, s * 2, cr);
      break;
    }
    case "deep_dive": {
      // Upward triangle beacon
      ctx.moveTo(x, y - r * 1.15);
      ctx.lineTo(x + r * 1.05, y + r * 0.85);
      ctx.lineTo(x - r * 1.05, y + r * 0.85);
      ctx.closePath();
      break;
    }
    default: {
      // Circle (domain, source, claim)
      ctx.arc(x, y, r, 0, Math.PI * 2);
      break;
    }
  }
}

export function GraphPage() {
  const { graph, loadGraph, openSource, openEntity, theme } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [scope, setScope] = useState<GraphScope>("featured");
  const [activeDomains, setActiveDomains] = useState<Set<DomainId | "cross-domain">>(
    () => new Set([...ALL_DOMAINS, "cross-domain"])
  );
  const [activeNodeTypes, setActiveNodeTypes] = useState<Set<GraphNodeType>>(
    () => new Set(ALL_NODE_TYPES)
  );
  const [activeEdgeTypes, setActiveEdgeTypes] = useState<Set<GraphEdgeType>>(
    () => new Set(ALL_EDGE_TYPES)
  );
  const [semanticMinWeight, setSemanticMinWeight] = useState<number>(1.0);
  const [filtersOpen, setFiltersOpen] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth >= 1280 : true)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  const [seedEntityIds, setSeedEntityIds] = useState<string[]>([]);
  const [activeQuestionParam, setActiveQuestionParam] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<{
    node: SimNode;
    sx: number;
    sy: number;
  } | null>(null);
  const [simPaused, setSimPaused] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ width: 960, height: 640 });
  const cameraRef = useRef<Camera>({ x: 0, y: 0, k: 0.92 });
  const targetCameraRef = useRef<Camera | null>(null);
  const paletteRef = useRef<ThemeCanvasPalette>(readThemePalette());

  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const simLinksRef = useRef<SimLink[]>([]);
  const nodeMapRef = useRef<Map<string, SimNode>>(new Map());
  const hoveredIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const neighborsRef = useRef<Map<string, Set<string>>>(new Map());
  const renderRef = useRef<() => void>(() => {});
  const rafRef = useRef<number | null>(null);

  const dragRef = useRef<{
    mode: "none" | "pan" | "node";
    pointerId: number;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    node: SimNode | null;
    moved: boolean;
  }>({
    mode: "none",
    pointerId: -1,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    node: null,
    moved: false,
  });

  useEffect(() => {
    void loadGraph();
  }, [loadGraph]);

  // Keep palette synced with theme changes
  useEffect(() => {
    // Allow CSS data-theme attribute tick to commit before reading computed vars
    const t = window.setTimeout(() => {
      paletteRef.current = readThemePalette();
      renderRef.current();
    }, 20);
    return () => window.clearTimeout(t);
  }, [theme]);

  // Keep refs synced with state for 60fps canvas draw
  useEffect(() => {
    selectedIdRef.current = selectedId;
    renderRef.current();
  }, [selectedId]);

  // Handle deep-link query params: ?node=, ?entities=, ?mode=, ?domain=, ?question=
  const deepLinkKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!graph) return;
    const paramNode = searchParams.get("node");
    const paramEntities = searchParams.get("entities");
    const paramMode = searchParams.get("mode");
    const paramDomain = searchParams.get("domain");
    const paramQuestion = searchParams.get("question");

    const linkKey = `${paramNode || ""}|${paramEntities || ""}|${paramMode || ""}|${paramDomain || ""}|${paramQuestion || ""}`;
    if (linkKey === "||||" || deepLinkKeyRef.current === linkKey) return;
    deepLinkKeyRef.current = linkKey;

    if (paramEntities) {
      const requested = paramEntities
        .split(",")
        .map((s) => s.trim())
        .filter((id) => graph.nodes.some((n) => n.id === id));
      if (requested.length > 0) {
        setSeedEntityIds(requested);
        setScope("entities");
        setFocusNodeId(null);
        setActiveDomains(new Set([...ALL_DOMAINS, "cross-domain"]));
        setActiveNodeTypes(new Set<GraphNodeType>(["entity", "domain", "source", "core_question"]));
        setSelectedId(requested[0]);
        if (paramQuestion) setActiveQuestionParam(paramQuestion);
        return;
      }
    }

    if (paramMode === "entities") {
      setSeedEntityIds([]);
      setScope("entities");
      setFocusNodeId(null);
      setActiveNodeTypes(new Set<GraphNodeType>(["entity", "domain", "source"]));
    }

    if (paramDomain && ALL_DOMAINS.includes(paramDomain as DomainId)) {
      setActiveDomains(new Set<DomainId | "cross-domain">([paramDomain as DomainId, "cross-domain"]));
      if (paramMode !== "entities") {
        setScope("full");
      }
    }

    if (paramQuestion) {
      setActiveQuestionParam(paramQuestion);
      const qExists = graph.nodes.some((n) => n.id === paramQuestion);
      if (qExists && !paramEntities) {
        setFocusNodeId(paramQuestion);
        setSelectedId(paramQuestion);
      }
    }

    if (paramNode) {
      const exists = graph.nodes.some((n) => n.id === paramNode);
      if (exists) {
        const inFeatured = graph.featured_subgraph.node_ids.includes(paramNode);
        if (!inFeatured && paramMode !== "entities") {
          setScope("full");
        }
        setSelectedId(paramNode);
      }
    }
  }, [graph, searchParams]);

  // Lookup maps for full graph (used for inspector & search across full graph)
  const fullNodeById = useMemo(() => {
    const map = new Map<string, GraphNode>();
    if (graph) {
      for (const n of graph.nodes) map.set(n.id, n);
    }
    return map;
  }, [graph]);

  const fullAdjacency = useMemo(() => {
    const map = new Map<
      string,
      Array<{ edge: GraphEdge; other: GraphNode; direction: "out" | "in" }>
    >();
    if (!graph) return map;
    for (const e of graph.edges) {
      const s = fullNodeById.get(e.source);
      const t = fullNodeById.get(e.target);
      if (!s || !t) continue;
      if (!map.has(s.id)) map.set(s.id, []);
      if (!map.has(t.id)) map.set(t.id, []);
      map.get(s.id)!.push({ edge: e, other: t, direction: "out" });
      map.get(t.id)!.push({ edge: e, other: s, direction: "in" });
    }
    return map;
  }, [graph, fullNodeById]);

  // Build filtered graph dataset
  const { visibleNodes, visibleEdges, featuredSet } = useMemo(() => {
    if (!graph) {
      return {
        visibleNodes: [] as GraphNode[],
        visibleEdges: [] as GraphEdge[],
        featuredSet: new Set<string>(),
      };
    }

    const fNodes = new Set(graph.featured_subgraph.node_ids);
    const fEdges = new Set(graph.featured_subgraph.edge_ids);

    // Base pool from scope
    let baseNodes: GraphNode[];
    let baseEdges: GraphEdge[];
    if (scope === "entities") {
      if (seedEntityIds.length > 0) {
        const seedSet = new Set(seedEntityIds);
        const keepIds = new Set<string>(seedEntityIds);
        // Add 1-hop neighbors, prioritizing connected entities, domains, and shared sources
        const neighborScore = new Map<string, number>();
        for (const sid of seedEntityIds) {
          const adj = fullAdjacency.get(sid) || [];
          for (const item of adj) {
            const other = item.other;
            if (seedSet.has(other.id)) continue;
            if (
              other.type !== "entity" &&
              other.type !== "domain" &&
              other.type !== "source" &&
              other.type !== "core_question"
            ) {
              continue;
            }
            const typeBoost =
              other.type === "domain"
                ? 100
                : other.type === "entity"
                  ? 30
                  : other.type === "core_question"
                    ? 20
                    : 5;
            neighborScore.set(
              other.id,
              (neighborScore.get(other.id) || 0) + typeBoost + (item.edge.weight || 1)
            );
          }
        }
        const rankedNeighbors = [...neighborScore.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 110);
        for (const [nid] of rankedNeighbors) keepIds.add(nid);

        baseNodes = graph.nodes.filter((n) => keepIds.has(n.id));
        baseEdges = graph.edges.filter(
          (e) => keepIds.has(e.source) && keepIds.has(e.target)
        );
      } else {
        // Entity Connections mode: all domains + entities + featured sources connecting them
        const keepIds = new Set<string>();
        for (const n of graph.nodes) {
          if (
            n.type === "domain" ||
            n.type === "entity" ||
            (n.type === "source" && fNodes.has(n.id))
          ) {
            keepIds.add(n.id);
          }
        }
        baseNodes = graph.nodes.filter((n) => keepIds.has(n.id));
        baseEdges = graph.edges.filter(
          (e) => keepIds.has(e.source) && keepIds.has(e.target)
        );
      }
    } else if (scope === "featured") {
      baseNodes = graph.nodes.filter((n) => fNodes.has(n.id));
      baseEdges = graph.edges.filter((e) => fEdges.has(e.id));
    } else {
      baseNodes = graph.nodes;
      baseEdges = graph.edges;
    }

    // Optional Ego Neighborhood focus mode
    if (focusNodeId) {
      const adj = fullAdjacency.get(focusNodeId) || [];
      const egoIds = new Set<string>([focusNodeId]);
      for (const item of adj) egoIds.add(item.other.id);
      // Include all nodes/edges in the full graph connecting inside egoIds
      baseNodes = graph.nodes.filter((n) => egoIds.has(n.id));
      baseEdges = graph.edges.filter(
        (e) => egoIds.has(e.source) && egoIds.has(e.target)
      );
    }

    // Apply domain & node type filters
    const keptNodeIds = new Set<string>();
    const filteredNodes = baseNodes.filter((n) => {
      if (!activeDomains.has(n.domain_id)) return false;
      if (!activeNodeTypes.has(n.type)) return false;
      keptNodeIds.add(n.id);
      return true;
    });

    // Apply edge type & semantic weight filters
    const filteredEdges = baseEdges.filter((e) => {
      if (!keptNodeIds.has(e.source) || !keptNodeIds.has(e.target)) return false;
      if (!activeEdgeTypes.has(e.type)) return false;
      const isSemantic = SEMANTIC_EDGE_TYPES.includes(e.type);
      if (isSemantic && e.weight < semanticMinWeight) return false;
      return true;
    });

    return {
      visibleNodes: filteredNodes,
      visibleEdges: filteredEdges,
      featuredSet: fNodes,
    };
  }, [
    graph,
    scope,
    focusNodeId,
    seedEntityIds,
    activeDomains,
    activeNodeTypes,
    activeEdgeTypes,
    semanticMinWeight,
    fullAdjacency,
  ]);

  // Smooth camera focus helper
  const focusCameraOn = useCallback((nodeId: string, desiredK = 1.45) => {
    const n = nodeMapRef.current.get(nodeId);
    if (!n) return;
    targetCameraRef.current = { x: -n.x, y: -n.y, k: desiredK };
    if (rafRef.current === null) {
      const step = () => {
        const tgt = targetCameraRef.current;
        if (!tgt) {
          rafRef.current = null;
          return;
        }
        const cam = cameraRef.current;
        cam.x += (tgt.x - cam.x) * 0.16;
        cam.y += (tgt.y - cam.y) * 0.16;
        cam.k += (tgt.k - cam.k) * 0.16;
        renderRef.current();
        if (
          Math.abs(tgt.x - cam.x) < 0.5 &&
          Math.abs(tgt.y - cam.y) < 0.5 &&
          Math.abs(tgt.k - cam.k) < 0.005
        ) {
          cameraRef.current = { ...tgt };
          targetCameraRef.current = null;
          rafRef.current = null;
          renderRef.current();
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    }
  }, []);

  const fitView = useCallback(() => {
    const nodes = simNodesRef.current;
    if (nodes.length === 0) return;
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const { width, height } = sizeRef.current;
    const spanX = Math.max(120, maxX - minX + 120);
    const spanY = Math.max(120, maxY - minY + 120);
    const k = Math.max(0.18, Math.min(1.6, Math.min(width / spanX, height / spanY) * 0.9));
    targetCameraRef.current = {
      x: -(minX + maxX) / 2,
      y: -(minY + maxY) / 2,
      k,
    };
    if (rafRef.current === null) {
      const step = () => {
        const tgt = targetCameraRef.current;
        if (!tgt) {
          rafRef.current = null;
          return;
        }
        const cam = cameraRef.current;
        cam.x += (tgt.x - cam.x) * 0.18;
        cam.y += (tgt.y - cam.y) * 0.18;
        cam.k += (tgt.k - cam.k) * 0.18;
        renderRef.current();
        if (
          Math.abs(tgt.x - cam.x) < 0.5 &&
          Math.abs(tgt.y - cam.y) < 0.5 &&
          Math.abs(tgt.k - cam.k) < 0.005
        ) {
          cameraRef.current = { ...tgt };
          targetCameraRef.current = null;
          rafRef.current = null;
          renderRef.current();
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    }
  }, []);

  // Main Canvas draw routine
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = paletteRef.current;
    const { width, height } = sizeRef.current;
    const cam = cameraRef.current;
    const nodes = simNodesRef.current;
    const links = simLinksRef.current;
    const activeId = hoveredIdRef.current || selectedIdRef.current;
    const activeNeighbors = activeId ? neighborsRef.current.get(activeId) : null;
    const isDimming = Boolean(activeId && activeNeighbors);

    ctx.save();
    ctx.fillStyle = palette.bgCanvas;
    ctx.fillRect(0, 0, width, height);

    // Subtle astrolabe dot grid in screen space
    const gridSpacing = Math.max(28, 46 * Math.min(1.4, Math.max(0.6, cam.k)));
    const offsetX = ((width / 2 + cam.x * cam.k) % gridSpacing + gridSpacing) % gridSpacing;
    const offsetY = ((height / 2 + cam.y * cam.k) % gridSpacing + gridSpacing) % gridSpacing;
    ctx.fillStyle = palette.gridDot;
    for (let gx = offsetX; gx < width; gx += gridSpacing) {
      for (let gy = offsetY; gy < height; gy += gridSpacing) {
        ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
      }
    }

    // Enter world coordinate space
    ctx.translate(width / 2, height / 2);
    ctx.scale(cam.k, cam.k);
    ctx.translate(cam.x, cam.y);

    // Draw edges (two passes when dimming so active edges pop cleanly above dim background)
    const drawEdgeBatch = (highlightedPass: boolean) => {
      for (let i = 0; i < links.length; i++) {
        const l = links[i];
        const isConnected =
          isDimming &&
          (l.source.id === activeId || l.target.id === activeId);
        if (highlightedPass !== isConnected) continue;

        const baseColor = getEdgeStrokeColor(l.raw.type, palette);
        const isSemantic = SEMANTIC_EDGE_TYPES.includes(l.raw.type);

        ctx.beginPath();
        if (l.raw.type === "contradicts") {
          ctx.setLineDash([4 / Math.max(0.5, cam.k), 3 / Math.max(0.5, cam.k)]);
        } else {
          ctx.setLineDash([]);
        }

        if (highlightedPass) {
          ctx.strokeStyle = baseColor;
          ctx.globalAlpha = isSemantic ? 0.92 : 0.65;
          ctx.lineWidth = (isSemantic ? 1.8 : 1.1) / Math.max(0.55, Math.min(1.6, cam.k));
        } else if (isDimming) {
          ctx.strokeStyle = baseColor;
          ctx.globalAlpha = isSemantic ? 0.08 : 0.03;
          ctx.lineWidth = 0.65 / Math.max(0.55, cam.k);
        } else {
          ctx.strokeStyle = baseColor;
          ctx.globalAlpha = isSemantic
            ? Math.min(0.68, 0.25 + (l.raw.weight - 1) * 0.24)
            : nodes.length > 600
              ? 0.25
              : 0.45;
          ctx.lineWidth = (isSemantic ? 1.05 : 0.65) / Math.max(0.6, Math.min(1.4, cam.k));
        }

        ctx.moveTo(l.source.x, l.source.y);
        ctx.lineTo(l.target.x, l.target.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    };

    drawEdgeBatch(false);
    if (isDimming) drawEdgeBatch(true);

    // Draw nodes
    ctx.globalAlpha = 1;
    const isDense = nodes.length > 650;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const isSelected = n.id === selectedIdRef.current;
      const isHovered = n.id === hoveredIdRef.current;
      const isNeighbor = isDimming && activeNeighbors!.has(n.id);
      const dimmed = isDimming && !isSelected && !isHovered && !isNeighbor;

      const color = getNodeColor(n, palette);
      const r = n.radius;

      ctx.globalAlpha = dimmed ? 0.14 : 1;

      // Halo ring for domains, selected, or hovered
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 5 / Math.max(0.6, cam.k), 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? palette.accentBrass : palette.inkPrimary;
        ctx.lineWidth = 2 / Math.max(0.6, cam.k);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 9 / Math.max(0.6, cam.k), 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.16;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (n.type === "domain" && !dimmed) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.38;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.globalAlpha = dimmed ? 0.14 : 1;
      }

      drawNodeShape(ctx, n, n.x, n.y, r);
      ctx.fillStyle = color;
      ctx.fill();

      if (
        !isDense ||
        n.type === "domain" ||
        n.type === "core_question" ||
        isSelected ||
        isHovered
      ) {
        ctx.strokeStyle = palette.bgCanvas;
        ctx.lineWidth = isSelected || isHovered ? 1.8 : 0.9;
        ctx.stroke();
      }
    }

    // Draw crisp archival labels on important / focused / zoomed nodes
    const labelScale = Math.max(0.65, Math.min(1.5, cam.k));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const isSelected = n.id === selectedIdRef.current;
      const isHovered = n.id === hoveredIdRef.current;
      const isNeighbor = isDimming && activeNeighbors!.has(n.id);

      const showAlways = n.type === "domain" || n.type === "core_question";
      const showMedium =
        cam.k > 0.78 && (n.type === "cosmology_model" || n.degree >= (isDense ? 24 : 11));
      const showZoomed = cam.k > 1.38 && n.type !== "claim";
      const showVeryZoomed = cam.k > 2.1;

      if (
        !isSelected &&
        !isHovered &&
        !(isDimming && isNeighbor && (cam.k > 0.55 || n.degree >= 8)) &&
        !showAlways &&
        !showMedium &&
        !showZoomed &&
        !showVeryZoomed
      ) {
        continue;
      }

      if (isDimming && !isSelected && !isHovered && !isNeighbor && !showAlways) {
        continue;
      }

      const fontSize =
        (isSelected || isHovered
          ? 12.5
          : n.type === "domain"
            ? 12
            : n.type === "core_question"
              ? 10.5
              : 9.5) / labelScale;

      ctx.font = `${
        isSelected || isHovered || n.type === "domain" ? 600 : 500
      } ${fontSize}px "Source Sans 3", -apple-system, sans-serif`;

      const text =
        n.label.length > 28 && !isSelected && !isHovered
          ? `${n.label.slice(0, 26)}…`
          : n.label;
      const ly = n.y + n.radius + 4 / labelScale;

      ctx.globalAlpha = isDimming && !isSelected && !isHovered && !isNeighbor ? 0.25 : 0.96;

      // Subtle readable backdrop pill behind label
      const metrics = ctx.measureText(text);
      const padX = 3.5 / labelScale;
      const padY = 1.5 / labelScale;
      ctx.fillStyle = palette.labelBg;
      ctx.fillRect(
        n.x - metrics.width / 2 - padX,
        ly - padY,
        metrics.width + padX * 2,
        fontSize + padY * 2.2
      );

      ctx.fillStyle =
        isSelected || isHovered
          ? palette.accentBrass
          : n.type === "domain"
            ? palette.inkPrimary
            : palette.inkSecondary;
      ctx.fillText(text, n.x, ly);
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }, []);

  renderRef.current = draw;

  // Build / restart d3-force simulation whenever visible graph changes
  useEffect(() => {
    if (!graph) return;
    simRef.current?.stop();

    const prevMap = nodeMapRef.current;
    const isLarge = visibleNodes.length > 650;
    const spread = isLarge ? 620 : focusNodeId ? 240 : 340;

    // Seed positions deterministically (domains in a celestial ring!)
    const simNodes: SimNode[] = visibleNodes.map((n, idx) => {
      const existing = prevMap.get(n.id);
      const radius = getNodeRadius(n);
      if (existing) {
        return { ...n, x: existing.x, y: existing.y, vx: 0, vy: 0, radius };
      }
      if (n.type === "domain") {
        const dIdx = ALL_DOMAINS.indexOf(n.domain_id as DomainId);
        const angle = ((dIdx >= 0 ? dIdx : idx) / ALL_DOMAINS.length) * Math.PI * 2 - Math.PI / 2;
        return {
          ...n,
          x: Math.cos(angle) * spread * 0.72,
          y: Math.sin(angle) * spread * 0.72,
          vx: 0,
          vy: 0,
          radius,
        };
      }
      const angle = idx * 2.3999632; // golden angle spiral for instant visual clarity
      const rDist = Math.sqrt((idx + 1) / Math.max(1, visibleNodes.length)) * spread;
      return {
        ...n,
        x: Math.cos(angle) * rDist,
        y: Math.sin(angle) * rDist,
        vx: 0,
        vy: 0,
        radius,
      };
    });

    const newNodeMap = new Map<string, SimNode>();
    for (const sn of simNodes) newNodeMap.set(sn.id, sn);

    const simLinks: SimLink[] = [];
    const neighbors = new Map<string, Set<string>>();
    for (const sn of simNodes) neighbors.set(sn.id, new Set());

    for (const e of visibleEdges) {
      const s = newNodeMap.get(e.source);
      const t = newNodeMap.get(e.target);
      if (!s || !t) continue;
      simLinks.push({ raw: e, source: s, target: t });
      neighbors.get(s.id)!.add(t.id);
      neighbors.get(t.id)!.add(s.id);
    }

    simNodesRef.current = simNodes;
    simLinksRef.current = simLinks;
    nodeMapRef.current = newNodeMap;
    neighborsRef.current = neighbors;

    const simulation = forceSimulation<SimNode>(simNodes)
      .force(
        "link",
        forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance((l) => {
            if (l.raw.type === "belongs_to") return isLarge ? 42 : 68;
            if (l.raw.type === "mentions") return isLarge ? 56 : 82;
            return isLarge ? 75 : 96;
          })
          .strength((l) => {
            if (l.raw.type === "belongs_to") return isLarge ? 0.25 : 0.35;
            if (l.raw.type === "agrees_with" || l.raw.type === "contradicts") return 0.18;
            return 0.08;
          })
      )
      .force(
        "charge",
        forceManyBody<SimNode>()
          .strength((n) => {
            if (n.type === "domain") return isLarge ? -260 : -420;
            if (n.type === "core_question") return isLarge ? -190 : -280;
            return isLarge ? -55 : -115;
          })
          .distanceMax(isLarge ? 360 : 520)
      )
      .force("center", forceCenter(0, 0).strength(0.06))
      .force(
        "collide",
        forceCollide<SimNode>()
          .radius((d) => d.radius + (isLarge ? 2.5 : 6))
          .iterations(1)
      )
      .alphaDecay(isLarge ? 0.042 : 0.028);

    // Pre-tick slightly so initial render immediately looks like a refined constellation
    const preTicks = isLarge ? 28 : 48;
    simulation.tick(preTicks);

    let tickCount = 0;
    simulation.on("tick", () => {
      tickCount++;
      draw();
      if (tickCount === 1 && deepLinkKeyRef.current && selectedIdRef.current) {
        focusCameraOn(selectedIdRef.current, 1.55);
      }
    });

    if (simPaused) {
      simulation.stop();
    }

    simRef.current = simulation;
    draw();

    // Auto-fit once on initial scope change when no deep link is active
    if (!selectedIdRef.current) {
      fitView();
    } else if (newNodeMap.has(selectedIdRef.current)) {
      focusCameraOn(selectedIdRef.current, focusNodeId ? 1.15 : 1.4);
    }

    return () => {
      simulation.stop();
    };
    // Intentionally omit simPaused so pausing doesn't rebuild the simulation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, visibleNodes, visibleEdges, focusNodeId]);

  // Pause / resume simulation
  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (simPaused) {
      sim.stop();
    } else {
      sim.alpha(0.25).restart();
    }
  }, [simPaused]);

  const hasGraph = Boolean(graph);

  // Cancel any pending camera animation on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      targetCameraRef.current = null;
    };
  }, []);

  // ResizeObserver + DPR sharpness
  useEffect(() => {
    if (!hasGraph) return;
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(420, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw, hasGraph]);

  // Coordinate conversions
  const screenToWorld = useCallback((sx: number, sy: number) => {
    const { width, height } = sizeRef.current;
    const cam = cameraRef.current;
    return {
      x: (sx - width / 2) / cam.k - cam.x,
      y: (sy - height / 2) / cam.k - cam.y,
    };
  }, []);

  const pickNodeAt = useCallback(
    (sx: number, sy: number): SimNode | null => {
      const { x, y } = screenToWorld(sx, sy);
      const cam = cameraRef.current;
      const hitPad = 6 / Math.max(0.4, cam.k);
      const nodes = simNodesRef.current;
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const dx = x - n.x;
        const dy = y - n.y;
        const thresh = n.radius + hitPad;
        if (dx * dx + dy * dy <= thresh * thresh) return n;
      }
      return null;
    },
    [screenToWorld]
  );

  // Pointer interactions (drag node / pan canvas / hover / click)
  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    targetCameraRef.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);

    const hit = pickNodeAt(sx, sy);
    if (hit) {
      dragRef.current = {
        mode: "node",
        pointerId: e.pointerId,
        startX: sx,
        startY: sy,
        camStartX: cameraRef.current.x,
        camStartY: cameraRef.current.y,
        node: hit,
        moved: false,
      };
      hit.fx = hit.x;
      hit.fy = hit.y;
      if (!simPaused) simRef.current?.alphaTarget(0.22).restart();
    } else {
      dragRef.current = {
        mode: "pan",
        pointerId: e.pointerId,
        startX: sx,
        startY: sy,
        camStartX: cameraRef.current.x,
        camStartY: cameraRef.current.y,
        node: null,
        moved: false,
      };
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const drag = dragRef.current;

    if (drag.mode === "node" && drag.node) {
      const dist = Math.hypot(sx - drag.startX, sy - drag.startY);
      if (dist > 3) drag.moved = true;
      const world = screenToWorld(sx, sy);
      drag.node.fx = world.x;
      drag.node.fy = world.y;
      drag.node.x = world.x;
      drag.node.y = world.y;
      draw();
      return;
    }

    if (drag.mode === "pan") {
      const dx = sx - drag.startX;
      const dy = sy - drag.startY;
      if (Math.hypot(dx, dy) > 3) drag.moved = true;
      cameraRef.current.x = drag.camStartX + dx / cameraRef.current.k;
      cameraRef.current.y = drag.camStartY + dy / cameraRef.current.k;
      draw();
      return;
    }

    // Hover highlight
    const hit = pickNodeAt(sx, sy);
    const nextId = hit ? hit.id : null;
    if (hoveredIdRef.current !== nextId) {
      hoveredIdRef.current = nextId;
      e.currentTarget.style.cursor = hit ? "pointer" : "grab";
      setHoveredNode(hit ? { node: hit, sx, sy } : null);
      draw();
    } else if (hit) {
      setHoveredNode({ node: hit, sx, sy });
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag.mode === "node" && drag.node) {
      if (!simPaused) simRef.current?.alphaTarget(0);
      drag.node.fx = null;
      drag.node.fy = null;
      if (!drag.moved) {
        setSelectedId(drag.node.id);
        setSearchParams({ node: drag.node.id }, { replace: true });
      }
    } else if (drag.mode === "pan" && !drag.moved) {
      setSelectedId(null);
      setSearchParams({}, { replace: true });
    }

    dragRef.current = {
      mode: "none",
      pointerId: -1,
      startX: 0,
      startY: 0,
      camStartX: 0,
      camStartY: 0,
      node: null,
      moved: false,
    };
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  // Native non-passive wheel zoom listener so preventDefault() stops page scrolling
  useEffect(() => {
    if (!hasGraph) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetCameraRef.current = null;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = screenToWorld(sx, sy);

      const factor = e.deltaY < 0 ? 1.13 : 0.88;
      const cam = cameraRef.current;
      cam.k = Math.max(0.16, Math.min(4.8, cam.k * factor));

      const after = screenToWorld(sx, sy);
      cam.x += after.x - before.x;
      cam.y += after.y - before.y;
      draw();
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [hasGraph, screenToWorld, draw]);

  const zoomBy = (factor: number) => {
    targetCameraRef.current = null;
    cameraRef.current.k = Math.max(0.16, Math.min(4.8, cameraRef.current.k * factor));
    draw();
  };

  // Search autocomplete (searches full graph so users can jump straight to any node)
  const searchHits = useMemo(() => {
    if (!graph) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: GraphNode[] = [];
    for (const n of graph.nodes) {
      if (
        n.label.toLowerCase().includes(q) ||
        n.id.toLowerCase().includes(q) ||
        n.type.includes(q)
      ) {
        matches.push(n);
      }
      if (matches.length >= 24) break;
    }
    return matches.sort((a, b) => b.degree - a.degree).slice(0, 10);
  }, [graph, searchQuery]);

  const jumpToNode = useCallback(
    (nodeId: string) => {
      if (!featuredSet.has(nodeId) && scope === "featured" && !focusNodeId) {
        setScope("full");
      }
      setSelectedId(nodeId);
      setSearchParams({ node: nodeId }, { replace: true });
      setSearchQuery("");
      setSearchFocused(false);
      // Small delay if switching scope/ego to let new node map populate
      window.setTimeout(() => {
        focusCameraOn(nodeId, 1.5);
      }, 60);
    },
    [featuredSet, scope, focusNodeId, setSearchParams, focusCameraOn]
  );

  // Filter toggle helpers
  const toggleDomain = (d: DomainId | "cross-domain") => {
    setActiveDomains((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  };

  const toggleNodeType = (t: GraphNodeType) => {
    setActiveNodeTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  const toggleEdgeType = (t: GraphEdgeType) => {
    setActiveEdgeTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  const applyEdgePreset = (preset: "all" | "semantic" | "contradictions") => {
    if (preset === "all") {
      setActiveEdgeTypes(new Set(ALL_EDGE_TYPES));
      setSemanticMinWeight(1.0);
    } else if (preset === "semantic") {
      setActiveEdgeTypes(new Set(SEMANTIC_EDGE_TYPES));
      setSemanticMinWeight(1.7);
    } else {
      setActiveEdgeTypes(new Set<GraphEdgeType>(["contradicts"]));
      setSemanticMinWeight(1.5);
    }
  };

  const resetFilters = () => {
    setActiveDomains(new Set([...ALL_DOMAINS, "cross-domain"]));
    setActiveNodeTypes(new Set(ALL_NODE_TYPES));
    setActiveEdgeTypes(new Set(ALL_EDGE_TYPES));
    setSemanticMinWeight(1.0);
    setFocusNodeId(null);
    setSeedEntityIds([]);
    setActiveQuestionParam(null);
    setSearchParams({}, { replace: true });
  };

  const selectedNode = selectedId ? fullNodeById.get(selectedId) || null : null;
  const selectedEdges = selectedId ? fullAdjacency.get(selectedId) || [] : [];

  if (!graph) {
    return (
      <LoadingState label="Initializing Force-Directed Observatory…" />
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-5 py-5 space-y-4">
      {/* Top Observatory Control Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div
            className="font-mono-code text-[11px] uppercase tracking-widest"
            style={{ color: "var(--accent-brass)" }}
          >
            Interactive Knowledge Graph · Canvas Force Observatory
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
            {focusNodeId
              ? `Neighborhood: ${fullNodeById.get(focusNodeId)?.label ?? focusNodeId}`
              : scope === "entities" && seedEntityIds.length > 0
                ? `Entity Connection Network (${seedEntityIds.length} Focus Entities)`
                : scope === "entities"
                  ? "Entity Connections Across 15 Traditions"
                  : scope === "featured"
                    ? graph.featured_subgraph.title
                    : "Complete Esoteric Cosmology Graph"}
          </h1>
          <p className="text-xs sm:text-sm max-w-2xl" style={{ color: "var(--ink-secondary)" }}>
            Showing{" "}
            <strong className="font-mono-code tabular-nums" style={{ color: "var(--ink-primary)" }}>
              {visibleNodes.length.toLocaleString()}
            </strong>{" "}
            nodes and{" "}
            <strong className="font-mono-code tabular-nums" style={{ color: "var(--ink-primary)" }}>
              {visibleEdges.length.toLocaleString()}
            </strong>{" "}
            edges · drag nodes, scroll to zoom toward cursor, click any node to inspect cross-tradition links.
          </p>
        </div>

        {/* Scope switcher + Search-to-focus */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border p-0.5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setFocusNodeId(null);
                setSeedEntityIds([]);
                setActiveNodeTypes(new Set(ALL_NODE_TYPES));
                setScope("featured");
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  scope === "featured" && !focusNodeId
                    ? "var(--accent-brass-soft)"
                    : "transparent",
                color:
                  scope === "featured" && !focusNodeId
                    ? "var(--accent-brass)"
                    : "var(--ink-secondary)",
              }}
            >
              Featured ({graph.stats.featured_subgraph_node_count})
            </button>
            <button
              type="button"
              onClick={() => {
                setFocusNodeId(null);
                setActiveNodeTypes(new Set<GraphNodeType>(["entity", "domain", "source", "core_question"]));
                setScope("entities");
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  scope === "entities" && !focusNodeId
                    ? "var(--accent-celestial-soft)"
                    : "transparent",
                color:
                  scope === "entities" && !focusNodeId
                    ? "var(--accent-celestial)"
                    : "var(--ink-secondary)",
              }}
            >
              Entity Connections
            </button>
            <button
              type="button"
              onClick={() => {
                setFocusNodeId(null);
                setSeedEntityIds([]);
                setActiveNodeTypes(new Set(ALL_NODE_TYPES));
                setScope("full");
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  scope === "full" && !focusNodeId
                    ? "var(--accent-brass-soft)"
                    : "transparent",
                color:
                  scope === "full" && !focusNodeId
                    ? "var(--accent-brass)"
                    : "var(--ink-secondary)",
              }}
            >
              Full Graph ({graph.stats.node_count.toLocaleString()})
            </button>
          </div>

          {seedEntityIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSeedEntityIds([]);
                setActiveQuestionParam(null);
                setSearchParams({ mode: "entities" }, { replace: true });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                borderColor: "var(--accent-brass)",
                backgroundColor: "var(--accent-brass-soft)",
                color: "var(--accent-brass)",
              }}
            >
              <X className="h-3.5 w-3.5" />
              Clear {seedEntityIds.length}-Entity Subgraph{activeQuestionParam ? ` (${activeQuestionParam})` : ""}
            </button>
          )}

          {focusNodeId && (
            <button
              type="button"
              onClick={() => setFocusNodeId(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                borderColor: "var(--accent-celadon)",
                backgroundColor: "var(--accent-celadon-soft)",
                color: "var(--accent-celadon)",
              }}
            >
              <Focus className="h-3.5 w-3.5" />
              Exit Ego Focus
            </button>
          )}

          {/* Search-to-focus box */}
          <div className="relative w-64 sm:w-72">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search & focus any node…"
              className="w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs outline-none transition-colors focus:border-[var(--accent-brass)]"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--ink-primary)",
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: "var(--ink-muted)" }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {searchFocused && searchHits.length > 0 && (
              <div
                className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-72 overflow-y-auto rounded-lg border py-1"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-surface)",
                  boxShadow: "var(--shadow-card)",
                }}
              >
                {searchHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onMouseDown={() => jumpToNode(hit.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs cursor-pointer hover:bg-[var(--accent-brass-soft)]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium" style={{ color: "var(--ink-primary)" }}>
                        {hit.label}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px]" style={{ color: "var(--ink-muted)" }}>
                        <span>{NODE_TYPE_META[hit.type]?.short}</span>
                        <span>·</span>
                        <span>{DOMAIN_SHORT_LABELS[hit.domain_id]}</span>
                        {!featuredSet.has(hit.id) && scope === "featured" && (
                          <span style={{ color: "var(--accent-brass)" }}>· switches to full</span>
                        )}
                      </div>
                    </div>
                    <span
                      className="shrink-0 font-mono-code text-[10px] tabular-nums"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      deg {hit.degree}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors"
            style={{
              borderColor: filtersOpen ? "var(--border-strong)" : "var(--border-hairline)",
              backgroundColor: filtersOpen ? "var(--accent-brass-soft)" : "var(--bg-surface)",
              color: filtersOpen ? "var(--accent-brass)" : "var(--ink-secondary)",
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Canvas Observatory Viewport */}
      <div
        ref={containerRef}
        className="relative h-[calc(100vh-225px)] min-h-[540px] max-h-[820px] w-full overflow-hidden rounded-xl border"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--bg-canvas)",
          boxShadow: "var(--shadow-card)",
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            if (hoveredIdRef.current !== null) {
              hoveredIdRef.current = null;
              setHoveredNode(null);
              draw();
            }
          }}
          className="block h-full w-full touch-none select-none"
          style={{ cursor: "grab" }}
        />

        {/* Floating Filter Rail (Left) */}
        {filtersOpen && (
          <div
            className="absolute top-3 left-3 z-20 flex max-h-[calc(100%-24px)] w-[264px] flex-col overflow-y-auto rounded-xl border p-3.5 space-y-3.5 backdrop-blur-md"
            style={{
              backgroundColor: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
              borderColor: "var(--border-hairline)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="flex items-center gap-1.5 font-mono-code text-[10px] uppercase tracking-widest"
                style={{ color: "var(--accent-brass)" }}
              >
                <Filter className="h-3 w-3" />
                Observatory Filters
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="font-mono-code text-[10px] cursor-pointer hover:underline"
                style={{ color: "var(--ink-muted)" }}
              >
                Reset
              </button>
            </div>

            {/* Quick Edge Presets */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All Edges" },
                  { id: "semantic", label: "Semantic ≥1.7" },
                  { id: "contradictions", label: "Contradictions" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyEdgePreset(p.id)}
                  className="rounded border px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-colors hover:brightness-110"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-surface-subtle)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Edge Type Toggles */}
            <div className="space-y-1.5">
              <div
                className="font-mono-code text-[10px] uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                Edge Relations
              </div>
              <div className="grid grid-cols-1 gap-1">
                {ALL_EDGE_TYPES.map((et) => {
                  const meta = EDGE_TYPE_META[et];
                  const active = activeEdgeTypes.has(et);
                  return (
                    <button
                      key={et}
                      type="button"
                      onClick={() => toggleEdgeType(et)}
                      className="flex items-center justify-between rounded-md border px-2 py-1 text-[11px] cursor-pointer transition-opacity"
                      style={{
                        borderColor: active ? meta.color : "var(--border-subtle)",
                        backgroundColor: active
                          ? `color-mix(in srgb, ${meta.color} 12%, transparent)`
                          : "transparent",
                        color: active ? "var(--ink-primary)" : "var(--ink-muted)",
                        opacity: active ? 1 : 0.65,
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block h-0.5 w-3.5"
                          style={{
                            backgroundColor: meta.dashed ? "transparent" : meta.color,
                            borderTop: meta.dashed ? `2px dashed ${meta.color}` : undefined,
                          }}
                        />
                        {meta.label}
                      </span>
                      <span className="font-mono-code text-[9px] tabular-nums opacity-80">
                        {scope === "featured" && !focusNodeId
                          ? graph.stats.featured_edges_by_type[et] ?? 0
                          : graph.stats.edges_by_type[et] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Semantic Weight Threshold Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span
                  className="font-mono-code text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Semantic Weight
                </span>
                <span
                  className="font-mono-code text-[10px] font-semibold tabular-nums"
                  style={{ color: "var(--accent-brass)" }}
                >
                  ≥ {semanticMinWeight.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.0}
                max={2.4}
                step={0.05}
                value={semanticMinWeight}
                onChange={(e) => setSemanticMinWeight(parseFloat(e.target.value))}
                className="w-full accent-[var(--accent-brass)] cursor-pointer"
              />
              <p className="text-[10px] leading-snug" style={{ color: "var(--ink-muted)" }}>
                Slide to ≥1.70 to filter out the small lexical-hint tail on{" "}
                <span className="font-mono-code">agrees_with</span> &amp;{" "}
                <span className="font-mono-code">contradicts</span> edges.
              </p>
            </div>

            {/* Node Types */}
            <div className="space-y-1.5">
              <div
                className="font-mono-code text-[10px] uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                Node Types
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_NODE_TYPES.map((nt) => {
                  const active = activeNodeTypes.has(nt);
                  return (
                    <button
                      key={nt}
                      type="button"
                      onClick={() => toggleNodeType(nt)}
                      title={`${NODE_TYPE_META[nt].label} (${NODE_TYPE_META[nt].shape})`}
                      className="rounded-md border px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-opacity"
                      style={{
                        borderColor: active ? "var(--border-strong)" : "var(--border-subtle)",
                        backgroundColor: active ? "var(--accent-brass-soft)" : "transparent",
                        color: active ? "var(--ink-primary)" : "var(--ink-muted)",
                        opacity: active ? 1 : 0.6,
                      }}
                    >
                      {NODE_TYPE_META[nt].short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Domains */}
            <div className="space-y-1.5">
              <div
                className="font-mono-code text-[10px] uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                Macro-Domains
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...ALL_DOMAINS, "cross-domain" as const].map((d) => {
                  const active = activeDomains.has(d);
                  const dot = DOMAIN_ACCENTS[d];
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDomain(d)}
                      className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] cursor-pointer transition-opacity"
                      style={{
                        borderColor: active ? dot : "var(--border-subtle)",
                        backgroundColor: active
                          ? `color-mix(in srgb, ${dot} 12%, transparent)`
                          : "transparent",
                        color: active ? "var(--ink-primary)" : "var(--ink-muted)",
                        opacity: active ? 1 : 0.55,
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: dot }}
                      />
                      {DOMAIN_SHORT_LABELS[d]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Floating Zoom & Camera Controls (Bottom Center / Left of Inspector) */}
        <div
          className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-xl border p-1 backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
            borderColor: "var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <button
            type="button"
            onClick={() => zoomBy(1.25)}
            aria-label="Zoom in"
            title="Zoom in"
            className="rounded-lg p-1.5 cursor-pointer hover:bg-[var(--accent-brass-soft)]"
            style={{ color: "var(--ink-secondary)" }}
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.8)}
            aria-label="Zoom out"
            title="Zoom out"
            className="rounded-lg p-1.5 cursor-pointer hover:bg-[var(--accent-brass-soft)]"
            style={{ color: "var(--ink-secondary)" }}
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={fitView}
            aria-label="Fit graph to view"
            title="Fit graph"
            className="rounded-lg p-1.5 cursor-pointer hover:bg-[var(--accent-brass-soft)]"
            style={{ color: "var(--ink-secondary)" }}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              fitView();
              simRef.current?.alpha(0.35).restart();
              setSimPaused(false);
            }}
            aria-label="Re-layout simulation"
            title="Re-layout & fit"
            className="rounded-lg p-1.5 cursor-pointer hover:bg-[var(--accent-brass-soft)]"
            style={{ color: "var(--ink-secondary)" }}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <div className="mx-0.5 h-4 w-px" style={{ backgroundColor: "var(--border-hairline)" }} />
          <button
            type="button"
            onClick={() => setSimPaused((p) => !p)}
            aria-label={simPaused ? "Resume physics" : "Pause physics"}
            title={simPaused ? "Resume physics" : "Pause physics"}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium cursor-pointer hover:bg-[var(--accent-brass-soft)]"
            style={{ color: simPaused ? "var(--accent-brass)" : "var(--ink-secondary)" }}
          >
            {simPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{simPaused ? "Paused" : "Live"}</span>
          </button>
        </div>

        {/* Hover Floating Tooltip */}
        {hoveredNode && !selectedNode && (
          <div
            className="pointer-events-none absolute z-30 max-w-[260px] rounded-lg border px-3 py-2 backdrop-blur-md"
            style={{
              left: Math.min(
                sizeRef.current.width - 272,
                Math.max(12, hoveredNode.sx + 16)
              ),
              top: Math.max(12, hoveredNode.sy - 14),
              backgroundColor: "color-mix(in srgb, var(--bg-surface) 96%, transparent)",
              borderColor: "var(--border-strong)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div className="font-medium text-xs leading-snug" style={{ color: "var(--ink-primary)" }}>
              {hoveredNode.node.label}
            </div>
            <div
              className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-code text-[10px]"
              style={{ color: "var(--ink-muted)" }}
            >
              <span>{NODE_TYPE_META[hoveredNode.node.type]?.short}</span>
              <span>·</span>
              <span style={{ color: DOMAIN_ACCENTS[hoveredNode.node.domain_id] }}>
                {DOMAIN_SHORT_LABELS[hoveredNode.node.domain_id]}
              </span>
              <span>·</span>
              <span>deg {hoveredNode.node.degree}</span>
            </div>
          </div>
        )}

        {/* Slide-Out Node Inspector */}
        {selectedNode && (
          <GraphInspector
            node={selectedNode}
            connectedEdges={selectedEdges}
            isNeighborhoodFocus={focusNodeId === selectedNode.id}
            onToggleNeighborhoodFocus={() => {
              setFocusNodeId((prev) =>
                prev === selectedNode.id ? null : selectedNode.id
              );
            }}
            onJumpToNode={jumpToNode}
            onOpenSource={openSource}
            onOpenEntity={openEntity}
            onClose={() => {
              setSelectedId(null);
              setSearchParams({}, { replace: true });
            }}
          />
        )}
      </div>

      {/* Shape Legend Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2 text-[11px]"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--bg-surface)",
          color: "var(--ink-secondary)",
        }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {ALL_NODE_TYPES.map((nt) => (
            <span key={nt} className="inline-flex items-center gap-1.5">
              <span
                className="font-mono-code text-[10px]"
                style={{ color: "var(--accent-brass)" }}
              >
                {nt === "domain"
                  ? "◎"
                  : nt === "core_question"
                    ? "◆"
                    : nt === "cosmology_model"
                      ? "⬡"
                      : nt === "entity"
                        ? "■"
                        : nt === "deep_dive"
                          ? "▲"
                          : nt === "source"
                            ? "●"
                            : "•"}
              </span>
              {NODE_TYPE_META[nt].label}
            </span>
          ))}
        </div>
        <div className="font-mono-code text-[10px]" style={{ color: "var(--ink-muted)" }}>
          Cross-domain edges: {graph.stats.cross_domain_edge_count.toLocaleString()}
        </div>
      </div>
    </div>
  );
}

export default GraphPage;
