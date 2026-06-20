import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { HelpCircle, ArrowLeft, X, Search, AlertTriangle, Info } from "lucide-react";

export const UX_C = {
  navy: "#0D1B3E",
  teal: "#0A9396",
  amber: "#EE9B00",
  red: "#AE2012",
  green: "#057A55",
  surface: "#F4F8FB",
  white: "#FFFFFF",
};

export type FaqItem = { pergunta: string; resposta: string };

export const FAQ_COMPARATIVO: FaqItem[] = [
  { pergunta: "How do I read the comparison table?", resposta: "Each row represents a regulatory topic. Columns show the equivalent provision in each jurisdiction and the alignment status." },
  { pergunta: "What does \"Conflict\" mean?", resposta: "Indicates divergent requirements or incompatible deadlines between jurisdictions. Amber rows require legal review before compliance decisions." },
  { pergunta: "What is \"Equivalent\"?", resposta: "Regulations address the same topic with substantially aligned requirements, although wording may differ." },
  { pergunta: "How do I export a comparison?", resposta: "Use the Export menu in the comparison detail to generate a PDF or Markdown of the full document." },
];

export const FAQ_RISCOS: FaqItem[] = [
  { pergunta: "How do I register a new risk?", resposta: "Use the New risk button at the top of the page or import via CSV. Always associate it with an AI system and assign an owner and level." },
  { pergunta: "What's the difference between High, Medium and Low?", resposta: "High — significant impact or high likelihood; Medium — requires planned treatment; Low — periodic monitoring." },
  { pergunta: "How do I link regulations to a risk?", resposta: "Open the risk detail and click regulation badges, or attach citations from Search Norms." },
  { pergunta: "What does each status mean?", resposta: "Identified — newly registered; In treatment — active plan; Mitigated — controls implemented; Accepted — residual risk tolerated; Closed — not currently relevant." },
];

export const FAQ_DASHBOARD: FaqItem[] = [
  { pergunta: "How do I read the dashboard KPIs?", resposta: "The top cards summarize registered systems, active risks and ongoing plans. Click the sections below for details." },
  { pergunta: "What are \"Processes in progress\"?", resposta: "AI systems in stages of the risk management cycle (inventory, assessment, monitoring). The bar indicates progress in the internal framework." },
  { pergunta: "How should I act on High-level risks?", resposta: "Open the risk in the Registry, link applicable regulations and create or update a Treatment Plan with deadline and owner." },
];

export const FAQ_MATRIZ: FaqItem[] = [
  { pergunta: "How do I interpret the matrix?", resposta: "Horizontal axis = likelihood; vertical = impact. Points in the top-right quadrant are High-level risks." },
  { pergunta: "What are Threats vs Opportunities?", resposta: "Use the toggle at the top to plot negative risks (threats) or potential gains (opportunities) separately." },
  { pergunta: "How do I export the matrix?", resposta: "Use the Export menu at the top-right to get a PDF or image of the current view." },
  { pergunta: "Does a point in the red zone require immediate action?", resposta: "Yes. High risks should have an active treatment plan or a documented formal acceptance decision." },
];

export const FAQ_PLANOS: FaqItem[] = [
  { pergunta: "What treatment strategies exist?", resposta: "Mitigate (reduce risk), Accept (tolerate residual), Transfer (insurance/contract) or Avoid (discontinue the process)." },
  { pergunta: "What does Overdue plan mean?", resposta: "The defined deadline has passed without completion. Review pending actions and renegotiate deadlines if needed." },
  { pergunta: "How do I link a plan to a risk?", resposta: "Each plan references a risk code (e.g.: R-003). Open the plan detail to see actions and indicators." },
  { pergunta: "When should I create a new plan?", resposta: "When identifying a High or Medium risk without an adequate response, or when a regulatory change affects existing risks." },
];

export const FAQ_SISTEMAS: FaqItem[] = [
  { pergunta: "How do I register a new system?", resposta: "Click New system and complete the wizard: identification, regulatory classification and normative outcome." },
  { pergunta: "What is regulatory classification?", resposta: "Categorizes the system based on purpose, data processed and applicable norms in the indexed jurisdictions — defines compliance obligations." },
  { pergunta: "What does the step bar indicate?", resposta: "Progress in the system risk management process (10 steps). Click View to continue where you left off." },
  { pergunta: "Can I archive a system?", resposta: "Yes, via the row action menu. Archived systems remain searchable but are excluded from active KPIs." },
];

export const FAQ_NORMAS: FaqItem[] = [
  { pergunta: "How do I perform a norms lookup?", resposta: "Describe your question in natural language, select the relevant jurisdictions and click Search. Use Ctrl+Enter (or ⌘ Enter on Mac) to send faster." },
  { pergunta: "What does the \"Verified\" badge mean?", resposta: "Indicates the excerpt was found in the indexed database and validated against the official source. Still confirm the applicable context for your case." },
  { pergunta: "What is \"Partial confidence\"?", resposta: "The citation is likely relevant but depends on additional factors (jurisdiction, scope or interpretation). Review with a legal specialist before deciding." },
  { pergunta: "How do I interpret \"Sources and reasoning\"?", resposta: "Shows how the AI cross-referenced regulations, why it included or excluded provisions and whether there are jurisdictional conflicts. Expand the block to see the full reasoning." },
  { pergunta: "How do I compare regulations?", resposta: "Include \"compare\" in the query and select the desired jurisdictions (e.g.: LGPD and Ley 21.719). The response will include a structured comparison table." },
];

type FloatingPos = { top: number; left: number };

function measureFloatingPosition(anchorEl: HTMLElement, panelEl: HTMLElement, gap = 6): FloatingPos {
  const anchor = anchorEl.getBoundingClientRect();
  const panel = panelEl.getBoundingClientRect();
  const margin = 8;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const panelW = panel.width || 220;
  const panelH = panel.height || 60;

  let top = anchor.bottom + gap;
  if (top + panelH > vh - margin) {
    top = Math.max(margin, anchor.top - panelH - gap);
  }

  let left = anchor.left;
  if (left + panelW > vw - margin) {
    left = Math.max(margin, anchor.right - panelW);
  }
  left = Math.max(margin, left);

  return { top, left };
}

export function InfoTip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<FloatingPos>({ top: 0, left: 0 });
  const [ready, setReady] = useState(false);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    setPos(measureFloatingPosition(anchor, panel));
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    updatePosition();
    setReady(true);
  }, [open, text, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onReposition = () => updatePosition();
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!anchorRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <span ref={anchorRef} style={{ display: "inline-flex", verticalAlign: "middle" }}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: "50%", background: "rgba(13,27,62,0.06)", border: "none", cursor: "pointer", padding: 0, color: "rgba(13,27,62,0.45)", marginLeft: 4 }}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
      >
        <HelpCircle size={11} />
      </button>
      {open && createPortal(
        <div
          ref={panelRef}
          role="tooltip"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            zIndex: 300,
            minWidth: 220,
            maxWidth: 280,
            backgroundColor: UX_C.navy,
            color: UX_C.white,
            borderRadius: 8,
            padding: "10px 12px",
            fontFamily: "'IBM Plex Sans', sans-serif",
            fontSize: 12,
            lineHeight: 1.55,
            boxShadow: "0 8px 24px rgba(13,27,62,0.25)",
            opacity: ready ? 1 : 0,
            pointerEvents: ready ? "auto" : "none",
          }}
        >
          {text}
        </div>,
        document.body,
      )}
    </span>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onCancel }: {
  open: boolean; title: string; message: string; confirmLabel: string;
  onConfirm: () => void; onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ux-confirm-title" style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(13,27,62,0.45)", padding: 16 }}>
      <div style={{ backgroundColor: UX_C.white, borderRadius: 12, padding: "22px 24px", maxWidth: 420, width: "100%", boxShadow: "0 16px 48px rgba(13,27,62,0.2)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: "rgba(238,155,0,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <AlertTriangle size={20} color={UX_C.amber} />
          </div>
          <div>
            <h3 id="ux-confirm-title" style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 15, fontWeight: 700, color: UX_C.navy, margin: "0 0 6px" }}>{title}</h3>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.65)", margin: 0, lineHeight: 1.55 }}>{message}</p>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={onCancel} style={{ backgroundColor: UX_C.white, color: "rgba(13,27,62,0.6)", border: "1px solid rgba(13,27,62,0.14)", borderRadius: 8, padding: "9px 16px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, cursor: "pointer", minHeight: 40 }}
            onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
            onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
            Cancel
          </button>
          <button onClick={onConfirm} style={{ backgroundColor: UX_C.teal, color: UX_C.white, border: "none", borderRadius: 8, padding: "9px 16px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 40 }}
            onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
            onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpPanel({ open, onClose, title, faq }: { open: boolean; onClose: () => void; title: string; faq: FaqItem[] }) {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;

  const filtered = faq.filter(
    (f) => !search.trim() || f.pergunta.toLowerCase().includes(search.toLowerCase()) || f.resposta.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ux-help-title" style={{ position: "fixed", inset: 0, zIndex: 150, display: "flex", justifyContent: "flex-end" }}>
      <button aria-label="Close help" onClick={onClose} style={{ flex: 1, background: "rgba(13,27,62,0.35)", border: "none", cursor: "pointer" }} />
      <aside style={{ width: 400, maxWidth: "100vw", height: "100%", backgroundColor: UX_C.white, boxShadow: "-8px 0 32px rgba(13,27,62,0.15)", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "18px 20px", borderBottom: "1px solid rgba(13,27,62,0.08)", display: "flex", alignItems: "center", gap: 10 }}>
          <HelpCircle size={20} color={UX_C.teal} />
          <h2 id="ux-help-title" style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 16, fontWeight: 700, color: UX_C.navy, margin: 0, flex: 1 }}>{title}</h2>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", padding: 6, display: "flex", borderRadius: 6 }}
            onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
            onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
            <X size={18} color="rgba(13,27,62,0.5)" />
          </button>
        </div>
        <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(13,27,62,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: UX_C.surface, border: "1px solid rgba(13,27,62,0.1)", borderRadius: 8, padding: "0 12px", height: 38 }}>
            <Search size={14} color="rgba(13,27,62,0.4)" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search help…"
              aria-label="Search help"
              style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: UX_C.navy }}
            />
          </div>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 20px 24px" }}>
          {filtered.length === 0 ? (
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.45)", margin: 0 }}>No results for &quot;{search}&quot;.</p>
          ) : (
            filtered.map((item, i) => (
              <div key={i} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: i < filtered.length - 1 ? "1px solid rgba(13,27,62,0.06)" : "none" }}>
                <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 600, color: UX_C.navy, margin: "0 0 6px" }}>{item.pergunta}</p>
                <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.6)", margin: 0, lineHeight: 1.6 }}>{item.resposta}</p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

export function BackButton({ onClick, label = "Back to dashboard" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: UX_C.teal, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, padding: "4px 0", borderRadius: 6, fontWeight: 500 }}
      onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
      onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
      <ArrowLeft size={14} />{label}
    </button>
  );
}

export function HelpButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Open help and documentation"
      style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: UX_C.white, color: UX_C.teal, border: `1px solid rgba(10,147,150,0.35)`, borderRadius: 8, padding: "8px 14px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 40, flexShrink: 0 }}
      onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
      onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
    >
      <HelpCircle size={15} />Help
    </button>
  );
}

export function PageNavBar({ onBack, backLabel, onHelp }: { onBack?: () => void; backLabel?: string; onHelp: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
      {onBack ? <BackButton onClick={onBack} label={backLabel} /> : <span />}
      <HelpButton onClick={onHelp} />
    </div>
  );
}

export function InterpretGuide({ items, title = "How to interpret" }: { items: string[]; title?: string }) {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "1px dashed rgba(13,27,62,0.18)", borderRadius: 8, padding: "8px 12px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: UX_C.teal, cursor: "pointer" }}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${UX_C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
        <Info size={13} />Show interpretation guide
      </button>
    );
  }
  return (
    <div style={{ backgroundColor: "rgba(10,147,150,0.06)", border: "1px solid rgba(10,147,150,0.2)", borderRadius: 10, padding: "14px 16px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Info size={16} color={UX_C.teal} />
          <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 600, color: UX_C.navy }}>{title}</span>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Collapse guide" style={{ background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex" }}>
          <X size={14} color="rgba(13,27,62,0.4)" />
        </button>
      </div>
      <ul style={{ margin: 0, paddingLeft: 18, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.65)", lineHeight: 1.65 }}>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
