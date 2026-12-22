import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import { DataProvider } from "./context/DataContext";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { CatalogPage } from "./pages/CatalogPage";
import { EntitiesPage } from "./pages/EntitiesPage";
import { GraphPage } from "./features/graph";
import { ConvergencePage } from "./features/convergence";
import { CosmologyPage } from "./features/cosmology";
import { TimelinePage } from "./features/timeline";
import { EssayReaderPage, EssaysIndexPage } from "./features/essays";
import { RabbitHolesPage } from "./features/rabbit-holes";
import { BooksPage } from "./features/books";
import { RegistryPage } from "./features/registry";
import { FuturePage } from "./features/future";
import { SynthesisPage } from "./features/synthesis";
import { ExplorationsPage } from "./features/explorations";
import { BeingsPage } from "./features/beings";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center space-y-4">
      <div className="font-mono-code text-xs uppercase tracking-widest" style={{ color: "var(--accent-brass)" }}>
        404 · Uncharted Coordinate
      </div>
      <h1 className="font-display text-4xl font-semibold">Archive Entry Not Found</h1>
      <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
        The coordinate you requested does not match a known section of the Comparative Observatory.
      </p>
      <div className="pt-2">
        <Link
          to="/"
          className="inline-flex items-center rounded-lg border px-4 py-2 text-sm font-medium"
          style={{
            borderColor: "var(--border-strong)",
            backgroundColor: "var(--accent-brass-soft)",
            color: "var(--accent-brass)",
          }}
        >
          Return to Observatory Atlas
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/synthesis" element={<SynthesisPage />} />
            <Route path="/explorations" element={<ExplorationsPage />} />
            <Route path="/beings" element={<BeingsPage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/entities" element={<EntitiesPage />} />
            <Route path="/graph" element={<GraphPage />} />
            <Route path="/convergence" element={<ConvergencePage />} />
            <Route path="/cosmology" element={<CosmologyPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/future" element={<FuturePage />} />
            <Route path="/questions" element={<EssaysIndexPage />} />
            <Route path="/questions/:slug" element={<EssayReaderPage />} />
            <Route path="/rabbit-holes" element={<RabbitHolesPage />} />
            <Route path="/books" element={<BooksPage />} />
            <Route path="/registry" element={<RegistryPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </DataProvider>
    </BrowserRouter>
  );
}

export default App;
