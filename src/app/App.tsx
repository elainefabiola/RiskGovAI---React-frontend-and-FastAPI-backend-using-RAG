/* MARKER-MAKE-KIT-INVOKED */
import { useState, useEffect, useMemo } from "react";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { ConsultarNormas } from "./components/ConsultarNormas";
import { ComparativoLista } from "./components/ComparativoLista";
import { ComparativoDetalhe } from "./components/ComparativoDetalhe";
import { MobileNav } from "./components/MobileNav";
import { MobileSearchBar } from "./components/MobileSearchBar";
import { MobileBreadcrumbs } from "./components/MobileBreadcrumbs";
import { useIsMobile } from "./hooks/useIsMobile";
import { DEFAULT_ROUTE, isRouteEnabled, resolveRoute } from "./config/featureFlags";
import { getComparativo, parseComparativoHash } from "./data/comparativos";
import { Menu, ShieldCheck } from "lucide-react";

type Crumb = { label: string; id?: string };

const BREADCRUMBS: Record<string, Crumb[]> = {
  normas: [{ label: "Compliance", id: "normas" }, { label: "Search Norms", id: "normas" }],
  jurisdicoes: [{ label: "Compliance", id: "normas" }, { label: "Compare Jurisdictions", id: "jurisdicoes" }],
  "jurisdicoes/detalhe": [{ label: "Compliance", id: "normas" }, { label: "Compare Jurisdictions", id: "jurisdicoes" }, { label: "International data transfer" }],
};

function getFilteredBreadcrumbs(activeItem: string): Crumb[] {
  const sidebarActive = activeItem.split("/")[0];
  return BREADCRUMBS[activeItem] ?? BREADCRUMBS[sidebarActive] ?? [];
}

const BACK_LABELS: Record<string, string> = {
  normas: "Back to search",
  jurisdicoes: "Back to comparisons",
  "jurisdicoes/detalhe": "Back to comparison",
};

function MobileTopbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header
      style={{
        height: 56,
        backgroundColor: "#0D1B3E",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 8px 0 4px",
        position: "sticky",
        top: 0,
        zIndex: 30,
        flexShrink: 0,
      }}
    >
      <button
        onClick={onMenuClick}
        style={{
          background: "none",
          border: "none",
          color: "rgba(255,255,255,0.8)",
          cursor: "pointer",
          padding: 10,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          minHeight: 44,
          minWidth: 44,
          justifyContent: "center",
        }}
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <ShieldCheck size={18} color="#0A9396" strokeWidth={2} />
        <span
          style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: 16,
            color: "#FFFFFF",
            letterSpacing: 0.2,
          }}
        >
          RiskGov<span style={{ color: "#0A9396" }}>AI</span>
        </span>
      </div>

      <div style={{ width: 44 }} aria-hidden="true" />
    </header>
  );
}

export default function App() {
  const isMobile = useIsMobile();
  const [activeItem, setActiveItem] = useState(DEFAULT_ROUTE);
  const [selectedComparativoId, setSelectedComparativoId] = useState("cmp-demo-01");
  const [navStack, setNavStack] = useState<string[]>([]);
  const [pendingNormasQuery, setPendingNormasQuery] = useState<string | undefined>();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const currentPage = isRouteEnabled(activeItem) ? activeItem : DEFAULT_ROUTE;
  const breadcrumbs = useMemo(() => {
    if (currentPage === "jurisdicoes/detalhe") {
      const cmp = getComparativo(selectedComparativoId);
      if (cmp) {
        return [
          { label: "Compliance", id: "normas" },
          { label: "Compare Jurisdictions", id: "jurisdicoes" },
          { label: cmp.nome },
        ];
      }
    }
    return getFilteredBreadcrumbs(currentPage);
  }, [currentPage, selectedComparativoId]);

  useEffect(() => {
    const hashId = parseComparativoHash();
    if (hashId && getComparativo(hashId)) {
      setSelectedComparativoId(hashId);
      setActiveItem("jurisdicoes/detalhe");
    }
  }, []);

  useEffect(() => {
    if (!isRouteEnabled(activeItem)) {
      setActiveItem(DEFAULT_ROUTE);
      setNavStack([]);
    }
  }, [activeItem]);

  function getBackLabel(fallback = DEFAULT_ROUTE) {
    if (navStack.length === 0) return BACK_LABELS[fallback] ?? "Back";
    const prev = navStack[navStack.length - 1];
    return BACK_LABELS[prev] ?? "Back";
  }

  function navigate(id: string, mode: "push" | "root" = "push") {
    const target = resolveRoute(id);
    if (target !== "normas") {
      setPendingNormasQuery(undefined);
    }
    if (mode === "root") {
      setNavStack([]);
    } else if (target !== activeItem) {
      setNavStack((stack) => [...stack, activeItem]);
    }
    setActiveItem(target);
  }

  function goBack(fallback = DEFAULT_ROUTE) {
    const safeFallback = resolveRoute(fallback);
    setNavStack((stack) => {
      if (stack.length === 0) {
        setActiveItem(safeFallback);
        return stack;
      }
      const copy = [...stack];
      let previous = copy.pop()!;
      while (!isRouteEnabled(previous) && copy.length > 0) {
        previous = copy.pop()!;
      }
      setActiveItem(isRouteEnabled(previous) ? previous : safeFallback);
      return copy;
    });
  }

  function navigateFromMenu(id: string) {
    setPendingNormasQuery(undefined);
    navigate(id, "root");
  }

  function handleSearchNormas(query: string) {
    setPendingNormasQuery(query);
    navigate("normas", "root");
  }

  function navigateToComparativo(id: string) {
    setSelectedComparativoId(id);
    window.location.hash = `comparativo/${id}`;
    navigate("jurisdicoes/detalhe");
  }

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
        backgroundColor: "#FFFFFF",
        fontFamily: "'IBM Plex Sans', sans-serif",
      }}
    >
      {!isMobile && <Sidebar activeItem={currentPage.split("/")[0]} onNavigate={navigateFromMenu} />}

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        {isMobile ? (
          <MobileTopbar onMenuClick={() => setMobileNavOpen(true)} />
        ) : (
          <Topbar
            breadcrumbs={breadcrumbs}
            onNavigate={(id) => navigate(id)}
            onNavigateRoot={navigateFromMenu}
            onSearchNormas={handleSearchNormas}
          />
        )}

        {isMobile && (
          <>
            <MobileSearchBar onSearchNormas={handleSearchNormas} />
            <MobileBreadcrumbs crumbs={breadcrumbs} onNavigate={navigateFromMenu} />
          </>
        )}

        <main
          id="main-content"
          style={{ flex: 1, overflowY: "auto", backgroundColor: "#FFFFFF" }}
        >
          {currentPage === "normas" ? (
            <ConsultarNormas
              initialQuery={pendingNormasQuery}
              backLabel={getBackLabel()}
              onBack={() => goBack()}
              onGoToComparativos={() => navigate("jurisdicoes", "root")}
            />
          ) : currentPage === "jurisdicoes" ? (
            <ComparativoLista
              onView={navigateToComparativo}
              onBack={() => goBack()}
              backLabel={getBackLabel()}
            />
          ) : currentPage === "jurisdicoes/detalhe" ? (
            <ComparativoDetalhe
              key={selectedComparativoId}
              comparativoId={selectedComparativoId}
              onBack={() => goBack("jurisdicoes")}
            />
          ) : null}
        </main>
      </div>

      {isMobile && (
        <MobileNav
          open={mobileNavOpen}
          activeItem={currentPage.split("/")[0]}
          onNavigate={navigateFromMenu}
          onClose={() => setMobileNavOpen(false)}
        />
      )}
    </div>
  );
}
