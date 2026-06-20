import { ChevronRight } from "lucide-react";

const C = { teal: "#0A9396", navy: "#0D1B3E" };

type Crumb = { label: string; id?: string };

type MobileBreadcrumbsProps = {
  crumbs: Crumb[];
  onNavigate: (id: string) => void;
};

export function MobileBreadcrumbs({ crumbs, onNavigate }: MobileBreadcrumbsProps) {
  if (crumbs.length === 0) return null;

  return (
    <nav
      aria-label="Structural navigation"
      style={{ padding: "6px 12px", backgroundColor: "#FFFFFF", borderBottom: "1px solid rgba(13,27,62,0.06)", flexShrink: 0, overflowX: "auto", whiteSpace: "nowrap" }}
    >
      <ol style={{ display: "flex", alignItems: "center", gap: 4, margin: 0, padding: 0, listStyle: "none" }}>
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          const clickable = !isLast && crumb.id;
          return (
            <li key={`${crumb.label}-${i}`} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              {clickable ? (
                <button
                  onClick={() => onNavigate(crumb.id!)}
                  style={{ background: "none", border: "none", padding: "2px 0", cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, color: C.teal, fontWeight: 500 }}
                >
                  {crumb.label}
                </button>
              ) : (
                <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, color: isLast ? C.navy : "rgba(13,27,62,0.45)", fontWeight: isLast ? 600 : 400 }}>
                  {crumb.label}
                </span>
              )}
              {!isLast && <ChevronRight size={12} color="rgba(13,27,62,0.25)" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
