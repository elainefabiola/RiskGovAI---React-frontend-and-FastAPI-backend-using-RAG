import { useState } from "react";
import { Search, ChevronRight, X, BookOpen, ArrowRight } from "lucide-react";
import { NORM_SEARCH_SUGGESTIONS } from "../data/globalSearch";

type BreadcrumbItem = {
  label: string;
  id?: string;
};

type TopbarProps = {
  breadcrumbs: BreadcrumbItem[];
  onNavigate: (id: string) => void;
  onNavigateRoot?: (id: string) => void;
  onSearchNormas?: (query: string) => void;
};

const C = {
  navy: "#0D1B3E",
  teal: "#0A9396",
};

export function Topbar({
  breadcrumbs,
  onNavigate,
  onNavigateRoot,
  onSearchNormas,
}: TopbarProps) {
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState("");

  const navRoot = onNavigateRoot ?? onNavigate;

  function submitNormasSearch(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    onSearchNormas?.(trimmed);
    setQuery("");
    setFocused(false);
  }

  const normSuggestions = query.trim()
    ? [query.trim(), ...NORM_SEARCH_SUGGESTIONS.filter((s) => s.toLowerCase() !== query.trim().toLowerCase())].slice(0, 4)
    : NORM_SEARCH_SUGGESTIONS;

  return (
    <header
      style={{
        height: 56,
        backgroundColor: "#FFFFFF",
        borderBottom: "1px solid rgba(13,27,62,0.1)",
        display: "flex",
        alignItems: "center",
        paddingLeft: 24,
        paddingRight: 20,
        gap: 16,
        position: "sticky",
        top: 0,
        zIndex: 30,
        flexShrink: 0,
      }}
    >
      <nav
        aria-label="Structural navigation"
        style={{ display: breadcrumbs.length === 0 ? "none" : "flex", alignItems: "center", gap: 6, flex: "0 0 auto" }}
      >
        {breadcrumbs.map((crumb, idx) => {
          const isLast = idx === breadcrumbs.length - 1;
          return (
            <span key={idx} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {idx > 0 && <ChevronRight size={13} color="rgba(13,27,62,0.35)" />}
              {!isLast && crumb.id ? (
                <button
                  onClick={() => crumb.id && navRoot(crumb.id)}
                  style={{
                    background: "none",
                    border: "none",
                    padding: "2px 4px",
                    cursor: "pointer",
                    fontFamily: "'IBM Plex Sans', sans-serif",
                    fontSize: 13,
                    color: C.teal,
                    borderRadius: 4,
                    minHeight: 44,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {crumb.label}
                </button>
              ) : (
                <span
                  style={{
                    fontFamily: "'IBM Plex Sans', sans-serif",
                    fontSize: 13,
                    color: isLast ? C.navy : "rgba(13,27,62,0.5)",
                    fontWeight: isLast ? 500 : 400,
                    padding: "2px 4px",
                  }}
                >
                  {crumb.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div style={{ flex: 1, maxWidth: 480, margin: "0 auto", position: "relative" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#F4F8FB",
            border: focused ? `1.5px solid ${C.teal}` : "1.5px solid rgba(13,27,62,0.12)",
            borderRadius: 8,
            padding: "0 12px",
            height: 36,
            transition: "border-color 0.15s",
          }}
        >
          <Search size={15} color={focused ? C.teal : "rgba(13,27,62,0.4)"} />
          <input
            type="search"
            placeholder="Search norms with AI…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 180)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitNormasSearch(query);
            }}
            style={{
              border: "none",
              background: "transparent",
              outline: "none",
              fontFamily: "'IBM Plex Sans', sans-serif",
              fontSize: 13,
              color: C.navy,
              width: "100%",
            }}
            aria-label="Norm search"
            aria-expanded={focused}
            aria-controls="normas-search-results"
          />
          {query && (
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQuery("")}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex", alignItems: "center", minHeight: 44 }}
              aria-label="Clear search"
            >
              <X size={14} color="rgba(13,27,62,0.4)" />
            </button>
          )}
        </div>

        {focused && (
          <div
            id="normas-search-results"
            role="listbox"
            style={{
              position: "absolute",
              top: "calc(100% + 6px)",
              left: 0,
              right: 0,
              backgroundColor: "#FFFFFF",
              border: "1px solid rgba(13,27,62,0.12)",
              borderRadius: 10,
              boxShadow: "0 8px 24px rgba(13,27,62,0.12)",
              overflow: "hidden",
              zIndex: 50,
              maxHeight: 360,
              overflowY: "auto",
              padding: "8px 0 10px",
            }}
          >
            {normSuggestions.map((sugg) => (
              <button
                key={sugg}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => submitNormasSearch(sugg)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: "10px 16px",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  textAlign: "left",
                  minHeight: 44,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#F4F8FB"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
              >
                <BookOpen size={14} color={C.teal} style={{ flexShrink: 0 }} />
                <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, flex: 1, lineHeight: 1.4 }}>{sugg}</span>
                <ArrowRight size={14} color="rgba(13,27,62,0.3)" />
              </button>
            ))}
            {query.trim() && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => submitNormasSearch(query)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  margin: "8px 16px 4px",
                  width: "calc(100% - 32px)",
                  padding: "10px 16px",
                  backgroundColor: C.teal,
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 8,
                  fontFamily: "'IBM Plex Sans', sans-serif",
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                  minHeight: 40,
                }}
              >
                <Search size={14} />Search &quot;{query.trim()}&quot;
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
