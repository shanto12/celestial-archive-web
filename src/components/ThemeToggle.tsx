import { Moon, Sun } from "lucide-react";
import { useData } from "../context/DataContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useData();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Light Archival Parchment theme" : "Switch to Dark Obsidian Observatory theme"}
      title={isDark ? "Light Archival Parchment" : "Dark Obsidian Observatory"}
      className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
      style={{
        borderColor: "var(--border-hairline)",
        backgroundColor: "var(--bg-surface)",
        color: "var(--ink-secondary)",
      }}
    >
      {isDark ? (
        <>
          <Sun className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
          <span className="hidden xl:inline">Parchment</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5" style={{ color: "var(--accent-brass)" }} />
          <span className="hidden xl:inline">Obsidian</span>
        </>
      )}
    </button>
  );
}
