import { useState } from "react";
import { Search, X, BookOpen } from "lucide-react";

const C = { navy: "#0D1B3E", teal: "#0A9396", white: "#FFFFFF", surface: "#F4F8FB" };

type MobileSearchBarProps = {
  onSearchNormas: (query: string) => void;
};

export function MobileSearchBar({ onSearchNormas }: MobileSearchBarProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  function handleSubmit() {
    const trimmed = query.trim();
    if (!trimmed) return;
    onSearchNormas(trimmed);
    setQuery("");
    setOpen(false);
  }

  if (!open) {
    return (
      <div style={{ padding: "8px 12px", backgroundColor: C.white, borderBottom: "1px solid rgba(13,27,62,0.08)", flexShrink: 0 }}>
        <button
          onClick={() => setOpen(true)}
          style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 14px", backgroundColor: C.surface, border: "1px solid rgba(13,27,62,0.1)", borderRadius: 8, cursor: "pointer", minHeight: 44 }}
          aria-label="Open norm search"
        >
          <Search size={16} color="rgba(13,27,62,0.4)" />
          <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: "rgba(13,27,62,0.45)" }}>
            Search norms with AI…
          </span>
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: "10px 12px", backgroundColor: C.white, borderBottom: "1px solid rgba(13,27,62,0.08)", flexShrink: 0, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, backgroundColor: C.surface, border: "1.5px solid rgba(13,27,62,0.12)", borderRadius: 8, padding: "0 12px", minHeight: 44 }}>
          <BookOpen size={15} color={C.teal} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
            placeholder="Describe your regulatory question…"
            aria-label="Norm search"
            autoFocus
            style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: C.navy }}
          />
          <button
            onClick={handleSubmit}
            disabled={!query.trim()}
            style={{ backgroundColor: query.trim() ? C.teal : "rgba(13,27,62,0.1)", color: query.trim() ? C.white : "rgba(13,27,62,0.35)", border: "none", borderRadius: 6, padding: "6px 12px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, fontWeight: 600, cursor: query.trim() ? "pointer" : "not-allowed", minHeight: 32 }}
          >
            Search
          </button>
        </div>
        <button onClick={() => { setOpen(false); setQuery(""); }} aria-label="Close search" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, border: "1px solid rgba(13,27,62,0.12)", borderRadius: 7, background: C.white, cursor: "pointer" }}>
          <X size={16} color="rgba(13,27,62,0.45)" />
        </button>
      </div>
    </div>
  );
}
