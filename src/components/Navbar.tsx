import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useData } from "../context/DataContext";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  /** Primary items stay in the top bar; "xl" items collapse into More below 1280px. */
  showFrom?: "lg" | "xl";
}

const PRIMARY_ITEMS: NavItem[] = [
  { to: "/synthesis", label: "Synthesis", showFrom: "lg" },
  { to: "/explorations", label: "32 Topics", showFrom: "lg" },
  { to: "/beings", label: "Beings", showFrom: "lg" },
  { to: "/graph", label: "Graph", showFrom: "lg" },
  { to: "/catalog", label: "Catalog", showFrom: "lg" },
  { to: "/questions", label: "Essays", showFrom: "xl" },
  { to: "/future", label: "Future", showFrom: "xl" },
  { to: "/registry", label: "Registry", showFrom: "lg" },
];

const MORE_ITEMS: NavItem[] = [
  { to: "/", label: "Atlas (Home)", end: true },
  { to: "/entities", label: "Entities" },
  { to: "/convergence", label: "Convergence Matrix" },
  { to: "/cosmology", label: "Cosmology" },
  { to: "/timeline", label: "Timeline" },
  { to: "/rabbit-holes", label: "Rabbit Holes" },
  { to: "/books", label: "Books" },
];

/** Items shown in the More menu only while they are hidden from the top bar (<xl). */
const MORE_XL_HIDDEN: NavItem[] = PRIMARY_ITEMS.filter((i) => i.showFrom === "xl");

const MOBILE_ITEMS: NavItem[] = [...PRIMARY_ITEMS, ...MORE_ITEMS];

function MoreMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const matches = (item: NavItem) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
  const moreActive = MORE_ITEMS.some(matches);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer"
        style={{
          color: moreActive ? "var(--accent-brass)" : "var(--ink-secondary)",
          backgroundColor: moreActive ? "var(--accent-brass-soft)" : "transparent",
        }}
      >
        More
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-52 rounded-lg border p-1.5 shadow-xl z-50"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-strong)",
          }}
        >
          {[...MORE_XL_HIDDEN.map((i) => ({ ...i, xlHidden: true })), ...MORE_ITEMS.map((i) => ({ ...i, xlHidden: false }))].map(
            (item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                role="menuitem"
                className={`block rounded-md px-3 py-2 text-[13px] font-medium whitespace-nowrap ${
                  item.xlHidden ? "xl:hidden" : ""
                }`}
                style={({ isActive }) => ({
                  color: isActive ? "var(--accent-brass)" : "var(--ink-secondary)",
                  backgroundColor: isActive ? "var(--accent-brass-soft)" : "transparent",
                })}
              >
                {item.label}
              </NavLink>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { openSearch } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: "var(--bg-glass)",
        borderColor: "var(--border-hairline)",
      }}
    >
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand Emblem */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 group"
          onClick={() => setMobileOpen(false)}
        >
          <svg
            viewBox="0 0 32 32"
            className="h-7 w-7 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="16"
              cy="16"
              r="13.5"
              stroke="var(--accent-brass)"
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
            <circle
              cx="16"
              cy="16"
              r="7.5"
              stroke="var(--accent-brass)"
              strokeWidth="1"
              strokeDasharray="2.5 2.5"
              strokeOpacity="0.7"
            />
            <line
              x1="16"
              y1="2"
              x2="16"
              y2="30"
              stroke="var(--accent-brass)"
              strokeWidth="0.8"
              strokeOpacity="0.5"
            />
            <line
              x1="2"
              y1="16"
              x2="30"
              y2="16"
              stroke="var(--accent-brass)"
              strokeWidth="0.8"
              strokeOpacity="0.5"
            />
            <circle cx="16" cy="16" r="2.2" fill="var(--accent-brass)" />
          </svg>
          <div className="leading-none">
            <div
              className="font-display text-lg font-semibold tracking-tight"
              style={{ color: "var(--ink-primary)" }}
            >
              Comparative Observatory
            </div>
            <div
              className="font-mono-code text-[9px] uppercase tracking-[0.18em] hidden sm:block mt-0.5"
              style={{ color: "var(--ink-muted)" }}
            >
              Cosmology &amp; Knowledge Archive
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-0.5">
          {PRIMARY_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={`rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                item.showFrom === "xl" ? "hidden xl:inline-block" : ""
              }`}
              style={({ isActive }) => ({
                color: isActive ? "var(--accent-brass)" : "var(--ink-secondary)",
                backgroundColor: isActive ? "var(--accent-brass-soft)" : "transparent",
              })}
            >
              {item.label}
            </NavLink>
          ))}
          <MoreMenu />
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openSearch}
            className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors cursor-pointer hover:brightness-110"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--ink-secondary)",
            }}
            aria-label="Open global archive search"
          >
            <Search className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
            <span className="hidden sm:inline">Search</span>
            <kbd
              className="hidden md:inline-block rounded border px-1 py-0.2 font-mono-code text-[10px]"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--ink-muted)",
              }}
            >
              ⌘K
            </kbd>
          </button>

          <ThemeToggle />

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex lg:hidden items-center justify-center rounded-md border p-1.5 cursor-pointer"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--ink-secondary)",
            }}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t px-4 py-3 grid grid-cols-2 gap-1.5"
          style={{
            borderColor: "var(--border-hairline)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          {MOBILE_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium"
              style={({ isActive }) => ({
                color: isActive ? "var(--accent-brass)" : "var(--ink-secondary)",
                backgroundColor: isActive ? "var(--accent-brass-soft)" : "transparent",
              })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
