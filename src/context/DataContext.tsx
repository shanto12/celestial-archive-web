import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  BooksData,
  CatalogData,
  ClaimRecord,
  ClaimsData,
  ConvergenceData,
  CosmologyData,
  EntitiesData,
  EntityRecord,
  ExplorationsData,
  BeingsData,
  EssayRecord,
  EssaysData,
  FutureScenariosData,
  GraphData,
  RabbitHolesData,
  RegistryItemsData,
  RegistrySourcesData,
  RegistryTopicsData,
  SourceRecord,
  SummaryData,
  SynthesisData,
  TimelineData,
} from "../types/data";

export type ThemeMode = "dark" | "light";

const DATA_BASE = (import.meta.env.VITE_DATA_BASE_URL || "/data").replace(/\/$/, "");

interface DataContextValue {
  // Active backend base URL
  dataBaseUrl: string;

  // Loaded bundles (null until fetched)
  summary: SummaryData | null;
  catalog: CatalogData | null;
  entities: EntitiesData | null;
  claims: ClaimsData | null;
  graph: GraphData | null;
  convergence: ConvergenceData | null;
  timeline: TimelineData | null;
  cosmology: CosmologyData | null;
  essays: EssaysData | null;
  books: BooksData | null;
  rabbitHoles: RabbitHolesData | null;
  registryTopics: RegistryTopicsData | null;
  registryItems: RegistryItemsData | null;
  registrySources: RegistrySourcesData | null;
  futureScenarios: FutureScenariosData | null;
  synthesis: SynthesisData | null;
  explorations: ExplorationsData | null;
  beings: BeingsData | null;

  // Deduplicated lazy loaders
  loadCatalog: () => Promise<CatalogData>;
  loadEntities: () => Promise<EntitiesData>;
  loadClaims: () => Promise<ClaimsData>;
  loadGraph: () => Promise<GraphData>;
  loadConvergence: () => Promise<ConvergenceData>;
  loadTimeline: () => Promise<TimelineData>;
  loadCosmology: () => Promise<CosmologyData>;
  loadEssays: () => Promise<EssaysData>;
  loadBooks: () => Promise<BooksData>;
  loadRabbitHoles: () => Promise<RabbitHolesData>;
  loadRegistryTopics: () => Promise<RegistryTopicsData>;
  loadRegistryItems: () => Promise<RegistryItemsData>;
  loadRegistrySources: () => Promise<RegistrySourcesData>;
  loadFutureScenarios: () => Promise<FutureScenariosData>;
  loadSynthesis: () => Promise<SynthesisData>;
  loadExplorations: () => Promise<ExplorationsData>;
  loadBeings: () => Promise<BeingsData>;

  // Fast canonical lookup maps (populated once bundle loads)
  sourceById: Map<string, SourceRecord>;
  entityById: Map<string, EntityRecord>;
  claimById: Map<string, ClaimRecord>;
  essayBySlug: Map<string, EssayRecord>;
  resolveSource: (id: string) => SourceRecord | undefined;
  resolveEntity: (id: string) => EntityRecord | undefined;

  // Global Source Drawer
  activeSourceId: string | null;
  openSource: (id: string) => void;
  closeSource: () => void;

  // Global Entity Dossier Drawer
  activeEntityId: string | null;
  openEntity: (id: string) => void;
  closeEntity: () => void;

  // Global Command Search (Cmd+K / Ctrl+K)
  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;

  // Theme
  theme: ThemeMode;
  toggleTheme: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (${res.status})`);
  }
  return (await res.json()) as T;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [entities, setEntities] = useState<EntitiesData | null>(null);
  const [claims, setClaims] = useState<ClaimsData | null>(null);
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [convergence, setConvergence] = useState<ConvergenceData | null>(null);
  const [timeline, setTimeline] = useState<TimelineData | null>(null);
  const [cosmology, setCosmology] = useState<CosmologyData | null>(null);
  const [essays, setEssays] = useState<EssaysData | null>(null);
  const [books, setBooks] = useState<BooksData | null>(null);
  const [rabbitHoles, setRabbitHoles] = useState<RabbitHolesData | null>(null);
  const [registryTopics, setRegistryTopics] = useState<RegistryTopicsData | null>(null);
  const [registryItems, setRegistryItems] = useState<RegistryItemsData | null>(null);
  const [registrySources, setRegistrySources] = useState<RegistrySourcesData | null>(null);
  const [futureScenarios, setFutureScenarios] = useState<FutureScenariosData | null>(null);
  const [synthesis, setSynthesis] = useState<SynthesisData | null>(null);
  const [explorations, setExplorations] = useState<ExplorationsData | null>(null);
  const [beings, setBeings] = useState<BeingsData | null>(null);

  const [activeSourceId, setActiveSourceId] = useState<string | null>(null);
  const [activeEntityId, setActiveEntityId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("observatory-theme");
      if (saved === "light" || saved === "dark") return saved;
    }
    return "dark";
  });

  // In-flight promise cache so concurrent components never double-fetch
  const cacheRef = useRef<Record<string, Promise<unknown>>>({});

  const makeLoader = useCallback(
    <T,>(key: string, url: string, setter: React.Dispatch<React.SetStateAction<T | null>>) => {
      return () => {
        if (!cacheRef.current[key]) {
          cacheRef.current[key] = fetchJson<T>(url)
            .then((data) => {
              setter(data);
              return data;
            })
            .catch((err) => {
              delete cacheRef.current[key];
              throw err;
            });
        }
        return cacheRef.current[key] as Promise<T>;
      };
    },
    []
  );

  const loadSummary = useMemo(
    () => makeLoader<SummaryData>("summary", `${DATA_BASE}/summary.json`, setSummary),
    [makeLoader]
  );
  const loadCatalog = useMemo(
    () => makeLoader<CatalogData>("catalog", `${DATA_BASE}/catalog.json`, setCatalog),
    [makeLoader]
  );
  const loadEntities = useMemo(
    () => makeLoader<EntitiesData>("entities", `${DATA_BASE}/entities.json`, setEntities),
    [makeLoader]
  );
  const loadClaims = useMemo(
    () => makeLoader<ClaimsData>("claims", `${DATA_BASE}/claims.json`, setClaims),
    [makeLoader]
  );
  const loadGraph = useMemo(
    () => makeLoader<GraphData>("graph", `${DATA_BASE}/graph.json`, setGraph),
    [makeLoader]
  );
  const loadConvergence = useMemo(
    () => makeLoader<ConvergenceData>("convergence", `${DATA_BASE}/convergence.json`, setConvergence),
    [makeLoader]
  );
  const loadTimeline = useMemo(
    () => makeLoader<TimelineData>("timeline", `${DATA_BASE}/timeline.json`, setTimeline),
    [makeLoader]
  );
  const loadCosmology = useMemo(
    () => makeLoader<CosmologyData>("cosmology", `${DATA_BASE}/cosmology.json`, setCosmology),
    [makeLoader]
  );
  const loadEssays = useMemo(
    () => makeLoader<EssaysData>("essays", `${DATA_BASE}/essays.json`, setEssays),
    [makeLoader]
  );
  const loadBooks = useMemo(
    () => makeLoader<BooksData>("books", `${DATA_BASE}/books.json`, setBooks),
    [makeLoader]
  );
  const loadRabbitHoles = useMemo(
    () => makeLoader<RabbitHolesData>("rabbitHoles", `${DATA_BASE}/rabbit-holes.json`, setRabbitHoles),
    [makeLoader]
  );
  const loadRegistryTopics = useMemo(
    () =>
      makeLoader<RegistryTopicsData>(
        "registryTopics",
        `${DATA_BASE}/registry-topics.json`,
        setRegistryTopics
      ),
    [makeLoader]
  );
  const loadRegistryItems = useMemo(
    () =>
      makeLoader<RegistryItemsData>(
        "registryItems",
        `${DATA_BASE}/registry-items.json`,
        setRegistryItems
      ),
    [makeLoader]
  );
  const loadRegistrySources = useMemo(
    () =>
      makeLoader<RegistrySourcesData>(
        "registrySources",
        `${DATA_BASE}/registry-sources.json`,
        setRegistrySources
      ),
    [makeLoader]
  );
  const loadFutureScenarios = useMemo(
    () =>
      makeLoader<FutureScenariosData>(
        "futureScenarios",
        `${DATA_BASE}/future.json`,
        setFutureScenarios
      ),
    [makeLoader]
  );
  const loadSynthesis = useMemo(
    () =>
      makeLoader<SynthesisData>(
        "synthesis",
        `${DATA_BASE}/synthesis.json`,
        setSynthesis
      ),
    [makeLoader]
  );

  const loadExplorations = useMemo(
    () =>
      makeLoader<ExplorationsData>(
        "explorations",
        `${DATA_BASE}/explorations.json`,
        setExplorations
      ),
    [makeLoader]
  );
  const loadBeings = useMemo(
    () => makeLoader<BeingsData>("beings", `${DATA_BASE}/beings.json`, setBeings),
    [makeLoader]
  );

  // Eagerly hydrate lightweight summary.json (23 KB) on mount
  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  // Sync theme to document root & localStorage
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("observatory-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const sourceById = useMemo(() => {
    const map = new Map<string, SourceRecord>();
    if (catalog) {
      for (const s of catalog.sources) {
        map.set(s.id, s);
      }
    }
    return map;
  }, [catalog]);

  const entityById = useMemo(() => {
    const map = new Map<string, EntityRecord>();
    if (entities) {
      for (const e of entities.entities) {
        map.set(e.id, e);
      }
    }
    return map;
  }, [entities]);

  const claimById = useMemo(() => {
    const map = new Map<string, ClaimRecord>();
    if (claims) {
      for (const c of claims.claims) {
        map.set(c.id, c);
      }
    }
    return map;
  }, [claims]);

  const essayBySlug = useMemo(() => {
    const map = new Map<string, EssayRecord>();
    if (essays) {
      for (const e of essays.essays) {
        map.set(e.slug, e);
      }
    }
    return map;
  }, [essays]);

  const resolveSource = useCallback(
    (id: string): SourceRecord | undefined => {
      if (!catalog) return undefined;
      const canonical = catalog.source_alias_map[id] || id;
      return sourceById.get(canonical);
    },
    [catalog, sourceById]
  );

  const resolveEntity = useCallback(
    (id: string): EntityRecord | undefined => {
      if (!entities) return undefined;
      const canonical = entities.entity_alias_map[id] || id;
      return entityById.get(canonical);
    },
    [entities, entityById]
  );

  const openSource = useCallback(
    (id: string) => {
      setActiveEntityId(null);
      setActiveSourceId(id);
      void loadCatalog();
      void loadClaims();
    },
    [loadCatalog, loadClaims]
  );

  const closeSource = useCallback(() => setActiveSourceId(null), []);

  const openEntity = useCallback(
    (id: string) => {
      setActiveSourceId(null);
      setActiveEntityId(id);
      void loadEntities();
      void loadClaims();
      void loadCatalog();
    },
    [loadEntities, loadClaims, loadCatalog]
  );

  const closeEntity = useCallback(() => setActiveEntityId(null), []);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const value: DataContextValue = useMemo(
    () => ({
      dataBaseUrl: DATA_BASE,
      summary,
      catalog,
      entities,
      claims,
      graph,
      convergence,
      timeline,
      cosmology,
      essays,
      books,
      rabbitHoles,
      registryTopics,
      registryItems,
      registrySources,
      futureScenarios,
      synthesis,
      explorations,
      beings,
      loadCatalog,
      loadEntities,
      loadClaims,
      loadGraph,
      loadConvergence,
      loadTimeline,
      loadCosmology,
      loadEssays,
      loadBooks,
      loadRabbitHoles,
      loadRegistryTopics,
      loadRegistryItems,
      loadRegistrySources,
      loadFutureScenarios,
      loadSynthesis,
      loadExplorations,
      loadBeings,
      sourceById,
      entityById,
      claimById,
      essayBySlug,
      resolveSource,
      resolveEntity,
      activeSourceId,
      openSource,
      closeSource,
      activeEntityId,
      openEntity,
      closeEntity,
      searchOpen,
      openSearch,
      closeSearch,
      theme,
      toggleTheme,
    }),
    [
      summary,
      catalog,
      entities,
      claims,
      graph,
      convergence,
      timeline,
      cosmology,
      essays,
      books,
      rabbitHoles,
      registryTopics,
      registryItems,
      registrySources,
      futureScenarios,
      synthesis,
      explorations,
      beings,
      loadCatalog,
      loadEntities,
      loadClaims,
      loadGraph,
      loadConvergence,
      loadTimeline,
      loadCosmology,
      loadEssays,
      loadBooks,
      loadRabbitHoles,
      loadRegistryTopics,
      loadRegistryItems,
      loadRegistrySources,
      loadFutureScenarios,
      loadSynthesis,
      loadExplorations,
      loadBeings,
      sourceById,
      entityById,
      claimById,
      essayBySlug,
      resolveSource,
      resolveEntity,
      activeSourceId,
      openSource,
      closeSource,
      activeEntityId,
      openEntity,
      closeEntity,
      searchOpen,
      openSearch,
      closeSearch,
      theme,
      toggleTheme,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used inside <DataProvider>");
  }
  return ctx;
}
