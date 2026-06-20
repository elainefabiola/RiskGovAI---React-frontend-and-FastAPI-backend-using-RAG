import { useState, useRef, useEffect, useCallback } from "react";
import {
  Plus, Eye, Trash2, Copy, ChevronDown, Clock,
  AlertTriangle, CheckCircle2, GitCompare, X, Sparkles,
} from "lucide-react";
import {
  PageNavBar, HelpPanel, ConfirmDialog, FAQ_COMPARATIVO, InterpretGuide,
} from "./shared/PageUx";
import {
  loadComparativos, deleteComparativo, duplicateComparativo, createComparativo,
  createComparativoFromPending, countConflitos, loadPendingCitations, getComparativo,
  defaultSelectedJurisdicaoIds,
  JURISDICTION_CATALOG, type Comparativo,
} from "../data/comparativos";
import {
  LEGAL_COMPARISON_EXAMPLES, type LegalComparisonExample,
} from "../data/demoExamples";
import { EXAMPLE_TO_COMPARATIVO_ID, getDemoExampleTitle } from "../data/comparisonExamplesSeed";
import { AVAILABLE_DOCUMENTS } from "../data/documentsCatalog";

const C = {
  navy: "#0D1B3E", teal: "#0A9396", tealLight: "#94D2BD",
  amber: "#EE9B00", red: "#AE2012", green: "#057A55",
  surface: "#F4F8FB", white: "#FFFFFF",
};

function NovaComparacaoModal({
  open, onClose, onCreated, pendingCount,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
  pendingCount: number;
}) {
  const [nome, setNome] = useState("");
  const [selected, setSelected] = useState<string[]>(() => defaultSelectedJurisdicaoIds());
  const [usePending, setUsePending] = useState(pendingCount > 0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setNome("");
      setSelected(defaultSelectedJurisdicaoIds());
      setUsePending(pendingCount > 0);
      setError("");
    }
  }, [open, pendingCount]);

  if (!open) return null;

  const canSubmit = nome.trim().length > 0 && selected.length >= 2;

  function toggleJur(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setError("");
  }

  function handleCreate(e?: React.FormEvent) {
    e?.preventDefault();
    if (!nome.trim()) {
      setError("Please provide a name for the comparison.");
      return;
    }
    if (selected.length < 2) {
      setError("Select at least 2 jurisdictions.");
      return;
    }
    try {
      let cmp: Comparativo | null | undefined;
      if (usePending && pendingCount > 0) {
        cmp = createComparativoFromPending(nome.trim(), selected);
      }
      if (!cmp) {
        cmp = createComparativo({ nome: nome.trim(), jurisdicaoIds: selected });
      }
      if (!getComparativo(cmp.id)) {
        setError("Could not save the comparison. Please try again.");
        return;
      }
      onCreated(cmp.id);
      onClose();
    } catch {
      setError("Error creating the comparison. Check whether the browser allows local storage.");
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, backgroundColor: "rgba(13,27,62,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form role="dialog" aria-labelledby="nova-comparacao-title" onSubmit={handleCreate}
        style={{ backgroundColor: C.white, borderRadius: 12, padding: "28px 28px 24px", width: "100%", maxWidth: 480, boxShadow: "0 20px 60px rgba(13,27,62,0.2)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 id="nova-comparacao-title" style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: C.navy, margin: 0, fontWeight: 400 }}>New comparison</h2>
          <button onClick={onClose} aria-label="Close"
            style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(13,27,62,0.4)", padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        <label style={{ display: "block", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, fontWeight: 600, color: "rgba(13,27,62,0.55)", marginBottom: 6 }}>
          Comparison name
        </label>
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="E.g.: International data transfer"
          style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid rgba(13,27,62,0.15)", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, marginBottom: 18, boxSizing: "border-box" }}
          autoFocus />

        <label style={{ display: "block", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, fontWeight: 600, color: "rgba(13,27,62,0.55)", marginBottom: 8 }}>
          Jurisdictions (minimum 2)
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          {JURISDICTION_CATALOG.map((j) => {
            const active = selected.includes(j.id);
            return (
              <button key={j.id} type="button" onClick={() => toggleJur(j.id)}
                style={{ padding: "6px 12px", borderRadius: 100, border: `1.5px solid ${active ? j.color : "rgba(13,27,62,0.15)"}`, backgroundColor: active ? `${j.color}14` : C.white, color: active ? j.color : "rgba(13,27,62,0.55)", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, fontWeight: active ? 700 : 400, cursor: "pointer" }}>
                {j.label}
              </button>
            );
          })}
        </div>

        {pendingCount > 0 && (
          <label style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18, cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy }}>
            <input type="checkbox" checked={usePending} onChange={(e) => setUsePending(e.target.checked)} />
            Include {pendingCount} citation{pendingCount > 1 ? "s" : ""} from Search Norms
          </label>
        )}

        {error && (
          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.red, margin: "0 0 14px" }}>{error}</p>
        )}
        {selected.length < 2 && (
          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: C.amber, margin: "0 0 14px" }}>
            Select {2 - selected.length} more jurisdiction{2 - selected.length > 1 ? "s" : ""} to continue.
          </p>
        )}

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button type="button" onClick={onClose}
            style={{ padding: "10px 18px", borderRadius: 8, border: "1px solid rgba(13,27,62,0.15)", background: C.white, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, cursor: "pointer", color: "rgba(13,27,62,0.6)" }}>
            Cancel
          </button>
          <button type="submit" disabled={!canSubmit}
            style={{ padding: "10px 20px", borderRadius: 8, border: "none", backgroundColor: !canSubmit ? "rgba(10,147,150,0.4)" : C.teal, color: C.white, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 500, cursor: !canSubmit ? "not-allowed" : "pointer" }}>
            Create comparison
          </button>
        </div>
      </form>
    </div>
  );
}

function ExampleComparisonsSection({
  examples,
  onSelect,
}: {
  examples: LegalComparisonExample[];
  onSelect: (exampleId: string) => void;
}) {
  return (
    <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden", marginBottom: 18 }}>
      <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(13,27,62,0.07)", display: "flex", alignItems: "center", gap: 8 }}>
        <Sparkles size={14} color={C.teal} />
        <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 700, color: C.navy, margin: 0, flex: 1 }}>Example Comparisons</h2>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.35)" }}>{examples.length} examples</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {examples.map((ex, i) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => onSelect(ex.id)}
            style={{
              display: "block",
              width: "100%",
              padding: "14px 18px",
              background: "transparent",
              border: "none",
              borderBottom: i < examples.length - 1 ? "1px solid rgba(13,27,62,0.05)" : "none",
              cursor: "pointer",
              textAlign: "left",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = C.surface; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
            onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "-2px"; }}
            onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
          >
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: "rgba(13,27,62,0.35)", fontWeight: 600, letterSpacing: "0.02em" }}>
              Example Comparison {i + 1}
            </span>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, color: C.navy, margin: "6px 0 4px", fontWeight: 600, lineHeight: 1.4 }}>
              {getDemoExampleTitle(ex.id)}
            </p>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.65)", margin: "0 0 10px", lineHeight: 1.45 }}>
              {ex.scenario}
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, color: "rgba(13,27,62,0.4)", fontWeight: 500 }}>Related Documents:</span>
              {ex.documentIds.map((docId) => {
                const doc = AVAILABLE_DOCUMENTS.find((d) => d.id === docId);
                return (
                  <span
                    key={docId}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 10,
                      color: doc?.color ?? C.teal,
                      backgroundColor: `${doc?.color ?? C.teal}12`,
                      borderRadius: 4,
                      padding: "1px 6px",
                      fontWeight: 600,
                    }}
                  >
                    {doc?.flag && <span style={{ fontSize: 10, lineHeight: 1 }} role="img" aria-label={doc.desc}>{doc.flag}</span>}
                    {doc?.label ?? docId}
                  </span>
                );
              })}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ActionsMenu({ cmp, onRefresh }: { cmp: Comparativo; onRefresh: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  function handleDuplicate() {
    duplicateComparativo(cmp.id);
    setOpen(false);
    onRefresh();
  }

  function handleDelete() {
    deleteComparativo(cmp.id);
    setConfirmDelete(false);
    setOpen(false);
    onRefresh();
  }

  return (
    <>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete comparison?"
        message={`The comparison \"${cmp.nome}\" will be permanently removed. This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
      <div ref={ref} style={{ position: "relative" }}>
        <button onClick={() => setOpen((o) => !o)}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, borderRadius: 6, border: "1px solid rgba(13,27,62,0.12)", background: C.white, cursor: "pointer", color: "rgba(13,27,62,0.4)" }}
          aria-label="More actions">
          <ChevronDown size={13} />
        </button>
        {open && (
          <div style={{ position: "absolute", top: "calc(100% + 4px)", right: 0, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.1)", borderRadius: 8, boxShadow: "0 8px 24px rgba(13,27,62,0.1)", zIndex: 60, overflow: "hidden", minWidth: 170 }}>
            {[
              { icon: <Copy size={13} />, label: "Duplicate", action: handleDuplicate },
              { icon: <Trash2 size={13} />, label: "Delete", danger: true, action: () => { setOpen(false); setConfirmDelete(true); } },
            ].map((item) => (
              <button key={item.label} onClick={item.action}
                style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "9px 13px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: item.danger ? C.red : C.navy, minHeight: 38 }}>
                {item.icon}{item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Row({ cmp, onView, onRefresh }: { cmp: Comparativo; onView: () => void; onRefresh: () => void }) {
  const [hov, setHov] = useState(false);
  const conflitos = countConflitos(cmp);

  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: "grid", gridTemplateColumns: "1fr 220px 110px 100px 130px 80px", gap: "0 12px", padding: "14px 20px", borderBottom: "1px solid rgba(13,27,62,0.06)", alignItems: "center", backgroundColor: hov ? C.surface : C.white, transition: "background 0.12s" }}>
      <div style={{ minWidth: 0 }}>
        <button onClick={onView}
          style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, color: C.teal, fontWeight: 600, textAlign: "left", textDecoration: "underline", textDecorationColor: "transparent", display: "block", width: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          onMouseEnter={(e) => { e.currentTarget.style.textDecorationColor = C.teal; }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecorationColor = "transparent"; }}>
          {cmp.nome}
        </button>
        <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: "rgba(13,27,62,0.4)" }}>
          {cmp.temas.length} topics · by {cmp.autor}
        </span>
      </div>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {cmp.jurisdicoes.map((j) => (
          <span key={j.id} style={{ display: "inline-flex", alignItems: "center", backgroundColor: `${j.color}14`, color: j.color, borderRadius: 100, padding: "3px 9px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, fontWeight: 700 }}>{j.label}</span>
        ))}
      </div>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "rgba(13,27,62,0.5)" }}>{cmp.data}</span>
      <div>
        {conflitos > 0 ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: "rgba(238,155,0,0.12)", color: C.amber, borderRadius: 100, padding: "4px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, fontWeight: 700 }}>
            <AlertTriangle size={11} />{conflitos} conflict{conflitos > 1 ? "s" : ""}
          </span>
        ) : (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: "rgba(5,122,85,0.08)", color: C.green, borderRadius: 100, padding: "4px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, fontWeight: 600 }}>
            <CheckCircle2 size={11} />No conflicts
          </span>
        )}
      </div>
      <button onClick={onView}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: C.white, color: "rgba(13,27,62,0.6)", border: "1px solid rgba(13,27,62,0.14)", borderRadius: 7, padding: "7px 13px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, cursor: "pointer", minHeight: 36 }}>
        <Eye size={13} />View
      </button>
      <ActionsMenu cmp={cmp} onRefresh={onRefresh} />
    </div>
  );
}

export function ComparativoLista({
  onView, onBack, backLabel,
}: {
  onView?: (id: string) => void;
  onBack?: () => void;
  backLabel?: string;
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [comparativos, setComparativos] = useState<Comparativo[]>(() => loadComparativos());
  const [pendingCount, setPendingCount] = useState(() => loadPendingCitations().length);

  const refresh = useCallback(() => {
    setComparativos(loadComparativos());
    setPendingCount(loadPendingCitations().length);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const totalConflitos = comparativos.reduce((s, c) => s + countConflitos(c), 0);

  function handleCreated(id: string) {
    refresh();
    if (getComparativo(id)) {
      onView?.(id);
    }
  }

  function handleExampleSelect(exampleId: string) {
    const comparativoId = EXAMPLE_TO_COMPARATIVO_ID[exampleId];
    if (comparativoId && getComparativo(comparativoId)) {
      onView?.(comparativoId);
    }
  }

  return (
    <div style={{ minHeight: "100%", backgroundColor: C.surface, padding: "28px 32px 48px" }}>
      <PageNavBar onBack={onBack} backLabel={backLabel ?? "Back to dashboard"} onHelp={() => setHelpOpen(true)} />

      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 22 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: C.navy, margin: "0 0 4px", fontWeight: 400 }}>Compare Jurisdictions</h1>
          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.45)", margin: 0 }}>
            Saved comparisons across regulations from multiple jurisdictions
          </p>
        </div>
        <button onClick={() => setModalOpen(true)}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, backgroundColor: C.teal, color: C.white, border: "none", borderRadius: 8, padding: "10px 20px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 500, cursor: "pointer", minHeight: 44, flexShrink: 0 }}>
          <Plus size={15} />New comparison
        </button>
      </div>

      {pendingCount > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", backgroundColor: "rgba(10,147,150,0.07)", border: "1px solid rgba(10,147,150,0.25)", borderRadius: 9, marginBottom: 18 }}>
          <Clock size={16} color={C.teal} />
          <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, flex: 1 }}>
            {pendingCount} citation{pendingCount > 1 ? "s" : ""} awaiting inclusion in a comparison
          </span>
          <button onClick={() => setModalOpen(true)}
            style={{ background: "none", border: "none", color: C.teal, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}>
            Create now
          </button>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
        {[
          { icon: <GitCompare size={14} />, label: "Comparisons", value: comparativos.length, color: C.navy },
          { icon: <AlertTriangle size={14} />, label: "Total conflicts", value: totalConflitos, color: C.amber },
          { icon: <CheckCircle2 size={14} />, label: "No conflicts", value: comparativos.filter((c) => countConflitos(c) === 0).length, color: C.green },
        ].map((s) => (
          <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 9, padding: "10px 16px" }}>
            <span style={{ color: s.color }}>{s.icon}</span>
            <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: s.color, lineHeight: 1 }}>{s.value}</span>
            <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, color: "rgba(13,27,62,0.45)" }}>{s.label}</span>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 18 }}>
        <InterpretGuide items={[
          "Conflicts indicate regulatory divergences that require legal review.",
          "Comparisons without conflicts may still have nuances — open the detail to review each topic.",
          "Use New comparison to cross-check jurisdictions relevant to your portfolio.",
        ]} />
      </div>

      <ExampleComparisonsSection
        examples={LEGAL_COMPARISON_EXAMPLES}
        onSelect={handleExampleSelect}
      />

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
        {LEGAL_COMPARISON_EXAMPLES.slice(0, 3).map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => handleExampleSelect(ex.id)}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.11)", borderRadius: 8, padding: "8px 13px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.55)", cursor: "pointer", minHeight: 36 }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.teal; e.currentTarget.style.color = C.teal; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(13,27,62,0.11)"; e.currentTarget.style.color = "rgba(13,27,62,0.55)"; }}
            onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
            onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
          >
            <GitCompare size={11} />{getDemoExampleTitle(ex.id)}
          </button>
        ))}
      </div>

      <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 220px 110px 100px 130px 80px", gap: "0 12px", padding: "10px 20px", borderBottom: "1px solid rgba(13,27,62,0.08)", alignItems: "center" }}>
          {["Comparison name", "Jurisdictions", "Date", "Conflicts", "", ""].map((h, i) => (
            <div key={i} style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, fontWeight: 600, color: "rgba(13,27,62,0.4)", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</div>
          ))}
        </div>
        {comparativos.length === 0 ? (
          <div style={{ padding: "48px 20px", textAlign: "center", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: "rgba(13,27,62,0.4)" }}>
            No comparisons saved. Click New comparison to get started.
          </div>
        ) : (
          comparativos.map((cmp) => (
            <Row key={cmp.id} cmp={cmp} onView={() => onView?.(cmp.id)} onRefresh={refresh} />
          ))
        )}
      </div>

      <NovaComparacaoModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={handleCreated} pendingCount={pendingCount} />
      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} title="Help — Compare Jurisdictions" faq={FAQ_COMPARATIVO} />
    </div>
  );
}
