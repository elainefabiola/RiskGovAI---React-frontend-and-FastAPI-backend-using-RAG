import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft, Download, ChevronDown, CheckCircle2,
  AlertTriangle, Minus, FileText, FileCode2, Link2,
  Check, BookOpen, Monitor, ChevronUp,
} from "lucide-react";
import { useIsMobile } from "../hooks/useIsMobile";
import {
  PageNavBar, HelpPanel, FAQ_COMPARATIVO, InterpretGuide, InfoTip, HelpButton,
} from "./shared/PageUx";
import {
  getComparativo, countConflitos, exportComparativoPdf, exportComparativoWord,
  copyComparativoLink, type Comparativo, type ComparativoTema, type CellStatus,
  type JurisdicaoRef, type ComparativoCell,
} from "../data/comparativos";

const C = {
  navy: "#0D1B3E", teal: "#0A9396", tealLight: "#94D2BD",
  amber: "#EE9B00", red: "#AE2012", green: "#057A55",
  surface: "#F4F8FB", white: "#FFFFFF",
};

const STATUS_TIPS: Record<CellStatus, string> = {
  "Required": "The law imposes an explicit obligation on this topic in the jurisdiction.",
  "Equivalent": "Requirements are substantially aligned between jurisdictions, with different wording.",
  "Allowed": "The law permits the practice, usually with conditions or caveats.",
  "Not addressed": "The framework does not directly address this topic; check complementary norms.",
  "Conflict": "Divergent or incompatible requirements — requires prioritized legal attention.",
};

const STATUS_MAP: Record<CellStatus, { color: string; bg: string; icon: React.ReactNode }> = {
  "Required":    { color: C.navy,  bg: "rgba(13,27,62,0.07)",    icon: <Check size={10} /> },
  "Equivalent":  { color: C.green, bg: "rgba(5,122,85,0.1)",     icon: <CheckCircle2 size={10} /> },
  "Allowed":     { color: C.teal,  bg: "rgba(10,147,150,0.1)",   icon: <CheckCircle2 size={10} /> },
  "Not addressed": { color: "rgba(13,27,62,0.4)", bg: "rgba(13,27,62,0.05)", icon: <Minus size={10} /> },
  "Conflict":    { color: C.amber, bg: "rgba(238,155,0,0.12)",   icon: <AlertTriangle size={10} /> },
};

function StatusBadge({ s }: { s: CellStatus }) {
  const st = STATUS_MAP[s];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, backgroundColor: st.bg, color: st.color, borderRadius: 100, padding: "3px 8px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 10.5, fontWeight: 600, whiteSpace: "nowrap" }}>
      {st.icon}{s}
    </span>
  );
}

function ExportMenu({ cmp }: { cmp: Comparativo }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  async function handleCopy() {
    try {
      await copyComparativoLink(cmp.id);
      setCopied(true);
      setOpen(false);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked */ }
  }

  const opts = [
    { icon: <FileText size={13} />, label: "Export as PDF", fn: () => { exportComparativoPdf(cmp); setOpen(false); } },
    { icon: <FileCode2 size={13} />, label: "Export as Word", fn: () => { exportComparativoWord(cmp); setOpen(false); } },
    { icon: <Link2 size={13} />, label: copied ? "Link copied!" : "Copy shareable link", fn: handleCopy },
  ];

  return (
    <div ref={ref} style={{ position: "relative" }}>
        <button onClick={() => setOpen((o) => !o)}
        style={{ display: "inline-flex", alignItems: "center", gap: 7, backgroundColor: C.white, color: "rgba(13,27,62,0.65)", border: "1px solid rgba(13,27,62,0.15)", borderRadius: 8, padding: "9px 16px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, cursor: "pointer", minHeight: 44, flexShrink: 0 }}
        aria-expanded={open} aria-haspopup="menu">
        <Download size={14} aria-hidden="true" />Export<ChevronDown size={12} />
      </button>
      {open && (
        <div role="menu" style={{ position: "absolute", top: "calc(100% + 5px)", right: 0, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.1)", borderRadius: 8, boxShadow: "0 8px 24px rgba(13,27,62,0.12)", zIndex: 60, overflow: "hidden", minWidth: 210 }}>
          {opts.map((opt) => (
            <button key={opt.label} onClick={opt.fn} role="menuitem"
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 14px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, minHeight: 40 }}>
              <span style={{ color: C.teal }}>{opt.icon}</span>{opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type FilterMode = "all" | "diff" | "similar";

const TEMA_COL_W = 180;
const JUR_COL_W = 280;

function emptyCell(): ComparativoCell {
  return { trecho: "The framework does not directly address this topic.", artigo: "—", status: "Not addressed" };
}

function filterTemas(temas: ComparativoTema[], jurisdicoes: JurisdicaoRef[], filter: FilterMode): ComparativoTema[] {
  return temas.filter((row) => {
    if (filter === "all") return true;
    const statuses = jurisdicoes.map((j) => (row.cells[j.id] ?? emptyCell()).status);
    if (filter === "diff") return new Set(statuses).size > 1 || row.conflito;
    if (filter === "similar") return new Set(statuses).size === 1 && !row.conflito;
    return true;
  });
}

function CompTable({ rows, jurisdicoes }: { rows: ComparativoTema[]; jurisdicoes: JurisdicaoRef[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (rows.length === 0) {
    return (
      <div style={{ padding: "52px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <BookOpen size={36} color="rgba(13,27,62,0.15)" strokeWidth={1.2} />
        <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: "rgba(13,27,62,0.4)", margin: 0 }}>No topics match the selected filter.</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }} ref={scrollRef}>
      <div style={{ minWidth: TEMA_COL_W + JUR_COL_W * jurisdicoes.length, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", position: "sticky", top: 0, zIndex: 10, backgroundColor: C.white }}>
          <div style={{ width: TEMA_COL_W, flexShrink: 0, padding: "12px 16px", borderBottom: "2px solid rgba(13,27,62,0.1)", borderRight: "2px solid rgba(13,27,62,0.08)", backgroundColor: C.surface }}>
            <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, fontWeight: 700, color: "rgba(13,27,62,0.4)", textTransform: "uppercase", letterSpacing: 0.6 }}>Topic</span>
          </div>
          {jurisdicoes.map((j) => (
            <div key={j.id} style={{ width: JUR_COL_W, flexShrink: 0, padding: "12px 18px", borderBottom: "2px solid rgba(13,27,62,0.1)", borderRight: "1px solid rgba(13,27,62,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: j.color, flexShrink: 0 }} aria-hidden="true" />
                <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, fontWeight: 700, color: j.color }}>{j.label}</span>
              </div>
            </div>
          ))}
        </div>

        {rows.map((row) => (
          <div key={row.id}
            style={{ display: "flex", backgroundColor: row.conflito ? "rgba(238,155,0,0.04)" : C.white, borderBottom: `1px solid ${row.conflito ? "rgba(238,155,0,0.18)" : "rgba(13,27,62,0.06)"}` }}>
            <div style={{ width: TEMA_COL_W, flexShrink: 0, padding: "16px", borderRight: "2px solid rgba(13,27,62,0.08)", backgroundColor: row.conflito ? "rgba(238,155,0,0.07)" : C.surface, display: "flex", flexDirection: "column", gap: 8, justifyContent: "flex-start" }}>
              <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 700, color: C.navy, lineHeight: 1.35 }}>{row.tema}</span>
              {row.conflito && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4, backgroundColor: "rgba(238,155,0,0.15)", color: C.amber, borderRadius: 100, padding: "3px 9px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 10.5, fontWeight: 700, alignSelf: "flex-start" }}>
                  <AlertTriangle size={10} />Conflict
                </span>
              )}
            </div>

            {jurisdicoes.map((j) => {
              const cell = row.cells[j.id] ?? emptyCell();
              const isConflictCell = row.conflito && cell.status === "Conflict";
              return (
                <div key={j.id}
                  style={{ width: JUR_COL_W, flexShrink: 0, padding: "16px 18px", borderRight: "1px solid rgba(13,27,62,0.06)", display: "flex", flexDirection: "column", gap: 10, backgroundColor: isConflictCell ? "rgba(238,155,0,0.04)" : "transparent" }}>
                  <blockquote style={{ margin: 0, padding: "10px 12px", backgroundColor: isConflictCell ? "rgba(238,155,0,0.08)" : C.surface, borderLeft: `3px solid ${isConflictCell ? C.amber : j.color}`, borderRadius: "0 6px 6px 0" }}>
                    <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: "rgba(13,27,62,0.72)", lineHeight: 1.6, margin: 0 }}>
                      {cell.trecho}
                    </p>
                  </blockquote>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: "rgba(13,27,62,0.4)", fontWeight: 500 }}>{cell.artigo !== "—" ? `${cell.artigo} · ${j.label}` : "—"}</span>
                    <StatusBadge s={cell.status} />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div style={{ minHeight: "100%", backgroundColor: C.surface, padding: "28px 32px 48px" }}>
      <PageNavBar onBack={onBack} backLabel="Back to comparisons" />
      <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: "rgba(13,27,62,0.5)" }}>
        Comparison not found. It may have been deleted.
      </p>
    </div>
  );
}

export function ComparativoDetalhe({ comparativoId, onBack }: { comparativoId: string; onBack: () => void }) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [expandedTema, setExpandedTema] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const isMobile = useIsMobile();

  const cmp = getComparativo(comparativoId);
  if (!cmp) return <NotFound onBack={onBack} />;

  const conflitosCount = countConflitos(cmp);
  const filtered = filterTemas(cmp.temas, cmp.jurisdicoes, filter);
  const jurLabels = cmp.jurisdicoes.map((j) => j.label).join(" · ");

  if (isMobile) {
    return (
      <div style={{ minHeight: "100%", backgroundColor: C.surface, padding: "20px 16px 48px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
          <button onClick={onBack}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: C.teal, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, padding: 0, fontWeight: 500 }}>
            <ArrowLeft size={15} /> Back
          </button>
          <HelpButton onClick={() => setHelpOpen(true)} />
        </div>

        <div style={{ backgroundColor: "rgba(238,155,0,0.08)", border: "1px solid rgba(238,155,0,0.3)", borderRadius: 10, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 20 }}>
          <Monitor size={20} color={C.amber} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 600, color: C.navy, margin: "0 0 4px" }}>
              Full functionality available on desktop
            </p>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.6)", margin: 0, lineHeight: 1.5 }}>
              The comparative table requires horizontal space for proper display.
            </p>
          </div>
        </div>

        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: C.navy, margin: "0 0 4px", fontWeight: 400 }}>{cmp.nome}</h1>
          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.45)", margin: "0 0 16px" }}>
          {jurLabels} — {cmp.temas.length} topics · {conflitosCount} conflicts
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {cmp.temas.map((row) => {
            const isOpen = expandedTema === row.id;
            return (
              <div key={row.id}
                style={{ border: `1px solid ${row.conflito ? "rgba(238,155,0,0.4)" : "rgba(13,27,62,0.09)"}`, borderRadius: 8, overflow: "hidden", backgroundColor: row.conflito ? "rgba(238,155,0,0.04)" : C.white }}>
                <button onClick={() => setExpandedTema(isOpen ? null : row.id)}
                  style={{ width: "100%", padding: "12px 14px", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, textAlign: "left" }}
                  aria-expanded={isOpen}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    {row.conflito && <AlertTriangle size={13} color={C.amber} style={{ flexShrink: 0 }} aria-label="Conflict" />}
                    <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 600, color: C.navy }}>{row.tema}</span>
                  </div>
                  {isOpen ? <ChevronUp size={14} color="rgba(13,27,62,0.4)" /> : <ChevronDown size={14} color="rgba(13,27,62,0.4)" />}
                </button>
                {isOpen && (
                  <div style={{ borderTop: "1px solid rgba(13,27,62,0.06)", display: "flex", flexDirection: "column" }}>
                    {cmp.jurisdicoes.map((jur) => {
                      const cell = row.cells[jur.id] ?? emptyCell();
                      return (
                        <div key={jur.id} style={{ padding: "12px 14px", borderBottom: "1px solid rgba(13,27,62,0.05)" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                            <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, fontWeight: 700, color: jur.color, backgroundColor: `${jur.color}14`, borderRadius: 4, padding: "2px 8px" }}>{jur.label}</span>
                            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: "rgba(13,27,62,0.4)" }}>{cell.artigo}</span>
                          </div>
                          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.75)", margin: 0, lineHeight: 1.55 }}>{cell.trecho}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} title="Help — Compare Jurisdictions" faq={FAQ_COMPARATIVO} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100%", backgroundColor: C.surface, padding: "28px 32px 48px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18 }}>
        <button onClick={onBack}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: C.teal, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, padding: "4px 0", borderRadius: 6, fontWeight: 500 }}>
          <ArrowLeft size={15} /> Back to comparisons
        </button>
        <HelpButton onClick={() => setHelpOpen(true)} />
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.teal, fontWeight: 700 }}>{cmp.id.toUpperCase()}</span>
            {cmp.jurisdicoes.map((j) => (
              <span key={j.id} style={{ display: "inline-flex", alignItems: "center", backgroundColor: `${j.color}14`, color: j.color, borderRadius: 100, padding: "3px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, fontWeight: 700 }}>{j.label}</span>
            ))}
            {conflitosCount > 0 && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: "rgba(238,155,0,0.12)", color: C.amber, borderRadius: 100, padding: "4px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, fontWeight: 700 }}>
            <AlertTriangle size={11} />{conflitosCount} conflict{conflitosCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: C.navy, margin: "0 0 4px", fontWeight: 400, lineHeight: 1.2 }}>{cmp.nome}</h1>
          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.45)", margin: 0 }}>
            {cmp.temas.length} topics compared · Updated on {cmp.data} · by {cmp.autor}
          </p>
        </div>
        <ExportMenu cmp={cmp} />
      </div>

      {conflitosCount > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", backgroundColor: "rgba(238,155,0,0.07)", border: "1px solid rgba(238,155,0,0.25)", borderRadius: 8, marginBottom: 18 }}>
            <AlertTriangle size={15} color={C.amber} />
          <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.7)" }}>
            <strong style={{ color: C.amber }}>{conflitosCount} {conflitosCount > 1 ? "topics have" : "topic has"} a regulatory conflict</strong> — highlighted amber rows require legal attention.
          </span>
        </div>
      )}

      <div style={{ marginBottom: 18 }}>
        <InterpretGuide items={[
          "Amber rows indicate regulatory conflicts between jurisdictions.",
          "Use the filters \"Differences only\" or \"Similarities only\" to focus your analysis.",
          "Hover over the ? icons in the status legend for details.",
        ]} />
      </div>

      <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(13,27,62,0.07)", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.45)", marginRight: 2 }}>Display:</span>
          <div style={{ display: "flex", backgroundColor: "rgba(13,27,62,0.06)", borderRadius: 8, padding: 3 }} role="group" aria-label="View filter">
            {([
              { id: "all", label: "All topics" },
              { id: "diff", label: "Differences only" },
              { id: "similar", label: "Similarities only" },
            ] as { id: FilterMode; label: string }[]).map((opt) => (
              <button key={opt.id} onClick={() => setFilter(opt.id)}
                style={{ padding: "6px 14px", borderRadius: 6, border: "none", cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, fontWeight: filter === opt.id ? 600 : 400, backgroundColor: filter === opt.id ? C.white : "transparent", color: filter === opt.id ? C.navy : "rgba(13,27,62,0.5)", boxShadow: filter === opt.id ? "0 1px 4px rgba(13,27,62,0.1)" : "none", transition: "all 0.15s", minHeight: 30, whiteSpace: "nowrap" }}
                aria-pressed={filter === opt.id}>
                {opt.label}
              </button>
            ))}
          </div>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: "rgba(13,27,62,0.35)", marginLeft: "auto" }}>
            {filtered.length} of {cmp.temas.length} topics
          </span>
        </div>
        <CompTable rows={filtered} jurisdicoes={cmp.jurisdicoes} />
      </div>

      <div style={{ marginTop: 14, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: "rgba(13,27,62,0.35)", fontWeight: 500 }}>Status:</span>
        {(Object.keys(STATUS_MAP) as CellStatus[]).map((s) => {
          const st = STATUS_MAP[s];
          return (
            <span key={s} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: "rgba(13,27,62,0.55)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 3, backgroundColor: st.bg, color: st.color, borderRadius: 100, padding: "2px 7px", fontSize: 10.5, fontWeight: 600 }}>
                {st.icon}{s}
              </span>
              <InfoTip label={`Status: ${s}`} text={STATUS_TIPS[s]} />
            </span>
          );
        })}
      </div>
      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} title="Help — Compare Jurisdictions" faq={FAQ_COMPARATIVO} />
    </div>
  );
}
