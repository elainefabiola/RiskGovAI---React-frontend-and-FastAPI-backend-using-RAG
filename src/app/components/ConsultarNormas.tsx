import { useState, useRef, useEffect, useCallback, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import {
  Search, X, Plus, Loader2, ChevronDown, ChevronUp,
  ExternalLink, Link2, GitCompare, RotateCcw, Clock,
  AlertTriangle, BookOpen, CheckCircle2, Sparkles,
  Languages, PanelRightClose,
  PanelRightOpen, GitCompareArrows,
} from "lucide-react";
import { isPendingCitation, togglePendingCitation, loadPendingCitations } from "../data/comparativos";
import { AVAILABLE_DOCUMENTS, DEFAULT_DOCUMENT_IDS } from "../data/documentsCatalog";
import { EXAMPLE_QUERIES, type ExampleQuery } from "../data/exampleQueries";
import { normasApi } from "../../services/api";
import { useIsMobile } from "../hooks/useIsMobile";
import {
  InfoTip, ConfirmDialog, HelpPanel, PageNavBar, InterpretGuide, FAQ_NORMAS,
} from "./shared/PageUx";

const C = {
  navy: "#0D1B3E", teal: "#0A9396", tealLight: "#94D2BD",
  amber: "#EE9B00", red: "#AE2012", green: "#057A55",
  surface: "#F4F8FB", white: "#FFFFFF",
};

// ─── Types ────────────────────────────────────────────────────────────────────

type Variant = "idle" | "loading" | "result" | "empty";

interface Jurisdicao {
  id: string;
  label: string;
  desc: string;
  flag: string;
  color: string;
}

interface Citacao {
  id: string;
  jurisdicao: string;
  artigo: string;
  indexado: string;
  trecho: string;
  traducaoPT?: string;
  confianca: "alta" | "parcial";
  url: string;
}

interface ComparacaoLinha {
  aspecto: string;
  referencialA: string;
  referencialB: string;
  relacao: "Equivalent" | "Complementary" | "Divergent" | "Partial";
}

interface HistoricoItem {
  id: string;
  query: string;
  jurisdicoes: string[];
  data: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const JURISDICOES_DISPONIVEIS: Jurisdicao[] = AVAILABLE_DOCUMENTS.map((d) => ({
  id: d.id,
  label: d.label,
  desc: d.desc,
  flag: d.flag,
  color: d.color,
}));

const CITACOES: Citacao[] = [
  {
    id: "c1",
    jurisdicao: "LGPD",
    artigo: "Art. 20",
    indexado: "Dec 2025",
    trecho: `The data subject has the right to request the review of decisions taken solely on the basis of automated processing of personal data that affect their interests, including decisions intended to define their personal, professional, consumer and credit profile or aspects of their personality.`,
    confianca: "alta",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
  },
  {
    id: "c2",
    jurisdicao: "Ley 21.719",
    artigo: "Art. 12",
    indexado: "Mar 2026",
    trecho: `Every person has the right not to be subject to a decision based solely on automated processing of personal data, including profiling, that produces legal effects or significantly affects them, except when there is express consent or legal authorization.`,
    confianca: "alta",
    url: "https://www.bcn.cl/leychile/navegar?idNorma=1207272",
  },
  {
    id: "c3",
    jurisdicao: "Ley 1581",
    artigo: "Art. 15",
    indexado: "Jan 2026",
    trecho: `The personal data subject has the right to know, update and rectify information about them collected in databases. In automated processing that produces legal effects or significantly affects the subject, they may request human review of the decision.`,
    confianca: "alta",
    url: "https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981",
  },
  {
    id: "c4",
    jurisdicao: "LFPDPPP",
    artigo: "Art. 22",
    indexado: "Feb 2026",
    trecho: `The data subject shall have the right to access, rectify, cancel or oppose the processing of their personal data. When decisions are made based solely on automated processing, the data subject may request human intervention to review the decision.`,
    confianca: "parcial",
    url: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf",
  },
];

const COMPARACAO_LATAM: ComparacaoLinha[] = [
  {
    aspecto: "Automated decisions",
    referencialA: "Art. 20 — right to review exclusively automated decisions (LGPD)",
    referencialB: "Art. 12 — right not to be subject to exclusively automated decisions (Ley 21.719)",
    relacao: "Equivalent",
  },
  {
    aspecto: "Consent",
    referencialA: "Art. 7 — free, informed and unambiguous consent (LGPD)",
    referencialB: "Art. 4 — free, specific and informed consent (Ley 21.719)",
    relacao: "Equivalent",
  },
  {
    aspecto: "Sensitive data",
    referencialA: "Art. 11 — processing subject to consent or legal grounds (LGPD)",
    referencialB: "Art. 9 — special categories with explicit consent (Ley 21.719)",
    relacao: "Complementary",
  },
  {
    aspecto: "International transfer",
    referencialA: "Art. 33 — transfer subject to safeguards and ANPD authorization (LGPD)",
    referencialB: "Art. 28 — international transfer with adequate safeguards (Ley 21.719)",
    relacao: "Partial",
  },
  {
    aspecto: "Supervisory authority",
    referencialA: "ANPD — National Data Protection Authority (Brazil)",
    referencialB: "Data Protection Agency — provided for in Ley 21.719 (Chile)",
    relacao: "Divergent",
  },
];

const INTERPRET_NORMAS = [
  "Verified — excerpt validated in the indexed database; confirm applicability to your case.",
  "Partial confidence — likely relevance, but requires specialist review.",
  "Sources and reasoning — explains the normative cross-reference and possible conflicts.",
  "English excerpts display an option for automatic translation.",
];

const HISTORICO: HistoricoItem[] = [
  { id: "h1", query: "What are the explainability requirements for AI systems in credit decisions?", jurisdicoes: ["LGPD", "Ley 21.719"], data: "09/06/2026" },
  { id: "h2", query: "How to implement human contestation under LGPD Art. 20?", jurisdicoes: ["LGPD", "Ley 1581"], data: "07/06/2026" },
  { id: "h3", query: "Compare automated decision review rights between Brazil and Chile", jurisdicoes: ["LGPD", "Ley 21.719"], data: "05/06/2026" },
  { id: "h4", query: "Legal basis for data processing in B2B predictive models", jurisdicoes: ["LGPD", "LFPDPPP"], data: "02/06/2026" },
  { id: "h5", query: "Consent obligations for automated profiling in Colombia", jurisdicoes: ["Ley 1581"], data: "28/05/2026" },
];

const FONTES_RACIOCINIO = `The response was built by cross-referencing indexed primary sources from Latin America. LGPD Art. 20 is the most direct Brazilian provision for the right to review automated decisions. Ley 21.719 (Chile) and Ley 1581 (Colombia) include equivalent provisions on decisions based on automated processing. LFPDPPP (Mexico) was included because it applies to cross-border operations in the region, with partial confidence where local interpretation still depends on supplementary regulation.

No conflicting norms were found between LGPD and Ley 21.719 for this scenario. The other selected jurisdictions reinforce regional alignment on transparency and contestability in AI systems.`;

const HISTORICO_KEY = "riskgov_normas_historico";

function loadHistorico(): HistoricoItem[] {
  try {
    const raw = localStorage.getItem(HISTORICO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HistoricoItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* ignore */ }
  return HISTORICO;
}

function saveHistoricoItem(item: HistoricoItem) {
  const current = loadHistorico();
  const next = [item, ...current.filter((h) => h.query !== item.query)].slice(0, 8);
  localStorage.setItem(HISTORICO_KEY, JSON.stringify(next));
}

const JUR_ID_TO_LABEL: Record<string, string> = Object.fromEntries(
  AVAILABLE_DOCUMENTS.map((d) => [d.id, d.label]),
);

function getCitationsForQuery(query: string, jurs: string[]): Citacao[] {
  const lower = query.toLowerCase();
  if (lower.includes("inexistente")) return [];

  const activeLabels = jurs.map((id) => JUR_ID_TO_LABEL[id]).filter(Boolean);
  const filtered = activeLabels.length > 0
    ? CITACOES.filter((c) => activeLabels.includes(c.jurisdicao))
    : CITACOES;

  if (isComparisonQuery(query, jurs)) {
    return filtered.slice(0, 2);
  }
  if (lower.includes("chile") || lower.includes("21719") || jurs.includes("ley21719")) {
    return filtered.filter((c) => c.jurisdicao === "LGPD" || c.jurisdicao === "Ley 21.719");
  }
  if (lower.includes("colômbia") || lower.includes("colombia") || lower.includes("1581") || jurs.includes("ley1581")) {
    return filtered.filter((c) => c.jurisdicao === "LGPD" || c.jurisdicao === "Ley 1581");
  }
  if (lower.includes("méxico") || lower.includes("mexico") || lower.includes("lfpdppp") || jurs.includes("lfpdppp")) {
    return filtered.filter((c) => c.jurisdicao === "LGPD" || c.jurisdicao === "LFPDPPP");
  }
  if (lower.includes("lgpd") || lower.includes("crédito") || lower.includes("credito") || lower.includes("contestação") || lower.includes("contestacao")) {
    return filtered.filter((c) => c.jurisdicao === "LGPD" || c.jurisdicao === "Ley 21.719");
  }
  return filtered.length > 0 ? filtered : CITACOES;
}

function getFontesForQuery(query: string, citationCount: number): string {
  if (isComparisonQuery(query, [])) {
    return `The structured comparison was generated by cross-referencing LGPD (Brazil) provisions with equivalent Latin American norms. ${citationCount} verifiable citation${citationCount !== 1 ? "s were" : " was"} identified to complement the comparative analysis with normative excerpts applicable to your scenario.`;
  }
  return FONTES_RACIOCINIO.replace("indexed primary sources", `${citationCount} indexed primary source${citationCount !== 1 ? "s" : ""}`);
}

function formatToday(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function isComparisonQuery(q: string, jurs: string[]): boolean {
  const lower = q.toLowerCase();
  const wantsCompare = lower.includes("comparar") || lower.includes("comparação") || lower.includes("comparacao")
    || lower.includes("compare") || lower.includes("comparison");
  if (!wantsCompare) return false;
  const hasBr = lower.includes("lgpd") || lower.includes("brasil") || jurs.includes("lgpd");
  const hasLatam = lower.includes("chile") || lower.includes("21719") || lower.includes("colômbia") || lower.includes("colombia") || lower.includes("1581") || lower.includes("méxico") || lower.includes("mexico") || lower.includes("lfpdppp")
    || jurs.some((id) => id !== "lgpd");
  return hasBr && hasLatam;
}

function isEnglishText(text: string): boolean {
  return /[a-z]/i.test(text) && !/[áàâãéêíóôõúç]/i.test(text);
}

const RELACAO_STYLE: Record<ComparacaoLinha["relacao"], { color: string; bg: string }> = {
  Equivalent: { color: C.green, bg: "rgba(5,122,85,0.1)" },
  Complementary: { color: C.teal, bg: "rgba(10,147,150,0.1)" },
  Partial: { color: C.amber, bg: "rgba(238,155,0,0.1)" },
  Divergent: { color: C.red, bg: "rgba(174,32,18,0.1)" },
};

function ComparacaoEstruturada() {
  return (
    <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden" }}>
      <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(13,27,62,0.07)", display: "flex", alignItems: "center", gap: 8, backgroundColor: "rgba(10,147,150,0.04)" }}>
        <GitCompareArrows size={16} color={C.teal} />
        <h3 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, fontWeight: 700, color: C.navy, margin: 0, flex: 1 }}>Structured comparison — 🇧🇷 LGPD × 🇨🇱 Ley 21.719</h3>
        <InfoTip label="Comparison help" text="Table automatically generated when the query requests comparison between frameworks. The Relation column indicates equivalence, complementarity, or divergence." />
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5 }}>
          <thead>
            <tr style={{ backgroundColor: C.surface }}>
              <th style={{ textAlign: "left", padding: "10px 14px", color: "rgba(13,27,62,0.5)", fontWeight: 600, fontSize: 11, borderBottom: "1px solid rgba(13,27,62,0.08)" }}>Aspect</th>
              <th style={{ textAlign: "left", padding: "10px 14px", color: "#2563eb", fontWeight: 600, fontSize: 11, borderBottom: "1px solid rgba(13,27,62,0.08)" }}>🇧🇷 LGPD</th>
              <th style={{ textAlign: "left", padding: "10px 14px", color: "#dc2626", fontWeight: 600, fontSize: 11, borderBottom: "1px solid rgba(13,27,62,0.08)" }}>🇨🇱 Ley 21.719</th>
              <th style={{ textAlign: "left", padding: "10px 14px", color: "rgba(13,27,62,0.5)", fontWeight: 600, fontSize: 11, borderBottom: "1px solid rgba(13,27,62,0.08)" }}>Relation</th>
            </tr>
          </thead>
          <tbody>
            {COMPARACAO_LATAM.map((row, i) => {
              const rs = RELACAO_STYLE[row.relacao];
              return (
                <tr key={row.aspecto} style={{ borderBottom: i < COMPARACAO_LATAM.length - 1 ? "1px solid rgba(13,27,62,0.05)" : "none" }}>
                  <td style={{ padding: "12px 14px", color: C.navy, fontWeight: 600, verticalAlign: "top", minWidth: 120 }}>{row.aspecto}</td>
                  <td style={{ padding: "12px 14px", color: "rgba(13,27,62,0.7)", lineHeight: 1.5, verticalAlign: "top" }}>{row.referencialA}</td>
                  <td style={{ padding: "12px 14px", color: "rgba(13,27,62,0.7)", lineHeight: 1.5, verticalAlign: "top" }}>{row.referencialB}</td>
                  <td style={{ padding: "12px 14px", verticalAlign: "top" }}>
                    <span style={{ display: "inline-block", backgroundColor: rs.bg, color: rs.color, borderRadius: 100, padding: "3px 10px", fontSize: 11, fontWeight: 600 }}>{row.relacao}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p style={{ margin: 0, padding: "12px 18px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, color: "rgba(13,27,62,0.45)", borderTop: "1px solid rgba(13,27,62,0.06)" }}>
        The citations below complement this comparison with verifiable excerpts from each framework.
      </p>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function JurisdicaoChip({ j, onRemove }: { j: Jurisdicao; onRemove: () => void }) {
  return (
    <div title={j.desc} style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: `${j.color}14`, border: `1px solid ${j.color}40`, borderRadius: 100, padding: "5px 10px 5px 12px" }}>
      <span style={{ fontSize: 14, lineHeight: 1 }} role="img" aria-label={j.desc}>{j.flag}</span>
      <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: j.color, fontWeight: 600 }}>{j.label}</span>
      <button onClick={onRemove}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, borderRadius: "50%", backgroundColor: `${j.color}25`, border: "none", cursor: "pointer", padding: 0, color: j.color }}
        aria-label={`Remove ${j.label}`}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${j.color}`; e.currentTarget.style.outlineOffset = "1px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
        <X size={9} />
      </button>
    </div>
  );
}

function AddJurisdicaoMenu({ active, onAdd }: { active: string[]; onAdd: (j: Jurisdicao) => void }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [ready, setReady] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const available = JURISDICOES_DISPONIVEIS.filter((j) => !active.includes(j.id));

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const anchorRect = anchor.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const margin = 8;
    const gap = 5;
    const panelW = panelRect.width || 200;
    const panelH = panelRect.height || available.length * 40;

    let top = anchorRect.bottom + gap;
    if (top + panelH > window.innerHeight - margin) {
      top = Math.max(margin, anchorRect.top - panelH - gap);
    }

    let left = anchorRect.left;
    if (left + panelW > window.innerWidth - margin) {
      left = Math.max(margin, anchorRect.right - panelW);
    }
    left = Math.max(margin, left);

    setPos({ top, left });
  }, [available.length]);

  useLayoutEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    updatePosition();
    setReady(true);
  }, [open, available.length, updatePosition]);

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

  if (available.length === 0) return null;

  return (
    <div ref={anchorRef} style={{ position: "relative", flexShrink: 0 }}>
      <button onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: C.white, border: "1px dashed rgba(13,27,62,0.22)", borderRadius: 100, padding: "5px 12px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.5)", cursor: "pointer", minHeight: 32 }}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
        <Plus size={12} />+ Jurisdiction
      </button>
      {open && createPortal(
        <div
          ref={panelRef}
          role="listbox"
          aria-label="Add jurisdiction"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            minWidth: 260,
            backgroundColor: C.white,
            border: "1px solid rgba(13,27,62,0.1)",
            borderRadius: 8,
            boxShadow: "0 8px 24px rgba(13,27,62,0.12)",
            zIndex: 300,
            overflow: "hidden",
            opacity: ready ? 1 : 0,
            pointerEvents: ready ? "auto" : "none",
          }}
        >
          {available.map((j) => (
            <button key={j.id} onClick={() => { onAdd(j); setOpen(false); }}
              role="option"
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 13px", background: "transparent", border: "none", cursor: "pointer", minHeight: 40 }}
              onMouseEnter={(e) => { e.currentTarget.style.background = C.surface; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
              onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "-2px"; }}
              onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
              <span style={{ fontSize: 16, lineHeight: 1, flexShrink: 0 }} role="img" aria-label={j.desc}>{j.flag}</span>
              <div style={{ textAlign: "left" }}>
                <span style={{ display: "block", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, fontWeight: 600 }}>{j.label}</span>
                <span style={{ display: "block", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, color: "rgba(13,27,62,0.45)", marginTop: 1 }}>{j.desc}</span>
              </div>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

function CitacaoCard({ c, onPendingChange }: { c: Citacao; onPendingChange?: () => void }) {
  const [linked, setLinked] = useState(false);
  const [confirmLink, setConfirmLink] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const compared = isPendingCitation(c.id);
  const jur = JURISDICOES_DISPONIVEIS.find((j) => j.label === c.jurisdicao);
  const jurId = jur?.id ?? c.jurisdicao.toLowerCase().replace(/\s+/g, "");
  const jurColor = jur?.color ?? C.navy;
  const hasEnglish = isEnglishText(c.trecho) && !!c.traducaoPT;
  const displayText = showTranslation && c.traducaoPT ? c.traducaoPT : c.trecho;

  function handleLinkClick() {
    if (linked) {
      setConfirmUnlink(true);
      return;
    }
    setConfirmLink(true);
  }

  function confirmLinkAction() {
    setLinked(true);
    setConfirmLink(false);
  }

  function handleCompareToggle() {
    togglePendingCitation({
      citationId: c.id,
      jurisdicaoId: jurId,
      jurisdicao: c.jurisdicao,
      artigo: c.artigo,
      trecho: c.trecho,
    });
    onPendingChange?.();
  }

  return (
    <>
      <ConfirmDialog
        open={confirmLink}
        title="Link citation to a risk?"
        message="This action registers the norm in the compliance dossier of the selected risk. Confirm only if the citation applies to the risk context."
        confirmLabel="Confirm link"
        onConfirm={confirmLinkAction}
        onCancel={() => setConfirmLink(false)}
      />
      <ConfirmDialog
        open={confirmUnlink}
        title="Unlink citation from risk?"
        message="The norm will no longer appear in the compliance dossier linked to the selected risk."
        confirmLabel="Unlink"
        onConfirm={() => { setLinked(false); setConfirmUnlink(false); }}
        onCancel={() => setConfirmUnlink(false)}
      />
      <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden" }}>
      {/* Top bar */}
      <div style={{ height: 3, backgroundColor: jurColor }} />

      <div style={{ padding: "16px 18px" }}>
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: `${jurColor}14`, color: jurColor, borderRadius: 100, padding: "3px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, fontWeight: 700 }}>
              {jur?.flag && <span style={{ fontSize: 13, lineHeight: 1 }} role="img" aria-label={jur.desc}>{jur.flag}</span>}
              <BookOpen size={10} />{c.jurisdicao}
            </span>
            {c.confianca === "parcial" && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: "rgba(238,155,0,0.1)", color: C.amber, borderRadius: 100, padding: "3px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, fontWeight: 600 }}>
                <AlertTriangle size={10} />Partial confidence — review with specialist
                <InfoTip label="What is partial confidence?" text="The citation has likely relevance, but depends on additional factors such as jurisdiction, scope, or interpretation. Review with a legal specialist before making compliance decisions." />
              </span>
            )}
            {c.confianca === "alta" && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, backgroundColor: "rgba(5,122,85,0.08)", color: C.green, borderRadius: 100, padding: "3px 9px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, fontWeight: 600 }}>
                <CheckCircle2 size={10} />Verified
                <InfoTip label="What does Verified mean?" text="The excerpt was found in the indexed database and validated against the official source. Always confirm whether the provision applies to your specific case." />
              </span>
            )}
          </div>
        </div>

        {/* Trecho monospace */}
        <blockquote style={{ margin: "0 0 14px", padding: "12px 14px", backgroundColor: C.surface, borderLeft: `3px solid ${jurColor}`, borderRadius: "0 6px 6px 0" }}>
          <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "rgba(13,27,62,0.75)", lineHeight: 1.65, margin: 0 }}>"{displayText}"</p>
          {hasEnglish && (
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 10, background: "none", border: "none", cursor: "pointer", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: C.teal, padding: 0, fontWeight: 500 }}
              onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; e.currentTarget.style.borderRadius = "4px"; }}
              onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
            >
              <Languages size={12} />
              {showTranslation ? "View original (English)" : "Show translation"}
            </button>
          )}
        </blockquote>

        {/* Footer row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.5)" }}>{c.artigo} {c.jurisdicao}</span>
            <span style={{ color: "rgba(13,27,62,0.2)", fontSize: 11 }}>·</span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.4)" }}>Indexed {c.indexado}</span>
            <span style={{ color: "rgba(13,27,62,0.2)", fontSize: 11 }}>·</span>
            <a href={c.url} target="_blank" rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: C.teal, textDecoration: "none", fontWeight: 500 }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.textDecoration = "underline"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.textDecoration = "none"; }}>
              View full text <ExternalLink size={10} />
            </a>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={handleLinkClick}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: linked ? "rgba(10,147,150,0.1)" : C.white, color: linked ? C.teal : "rgba(13,27,62,0.5)", border: `1px solid ${linked ? C.teal : "rgba(13,27,62,0.14)"}`, borderRadius: 6, padding: "5px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, cursor: "pointer", minHeight: 30, transition: "all 0.15s" }}
              onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
              onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
              <Link2 size={11} />{linked ? "Linked" : "Link to risk"}
            </button>
            <button onClick={handleCompareToggle}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: compared ? "rgba(10,147,150,0.1)" : C.white, color: compared ? C.teal : "rgba(13,27,62,0.5)", border: `1px solid ${compared ? C.teal : "rgba(13,27,62,0.14)"}`, borderRadius: 6, padding: "5px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, cursor: "pointer", minHeight: 30, transition: "all 0.15s" }}
              onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
              onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
              <GitCompare size={11} />{compared ? "In comparison" : "Add to comparison"}
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

function FontesRaciocinio({ text, sourceCount }: { text: string; sourceCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden" }}>
      <button onClick={() => setOpen((o) => !o)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "14px 18px", background: "transparent", border: "none", cursor: "pointer", minHeight: 50 }}
        aria-expanded={open}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "-2px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Sparkles size={15} color={C.teal} />
          <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 600, color: C.navy }}>Sources and reasoning</span>
          <InfoTip label="What is Sources and reasoning?" text="Explains how the AI cross-referenced norms, why it included or excluded provisions, and whether there are conflicts between jurisdictions. Expand to see the full reasoning." />
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.35)", backgroundColor: C.surface, borderRadius: 100, padding: "2px 8px" }}>{sourceCount} source{sourceCount !== 1 ? "s" : ""}</span>
        </div>
        {open ? <ChevronUp size={16} color="rgba(13,27,62,0.4)" /> : <ChevronDown size={16} color="rgba(13,27,62,0.4)" />}
      </button>
      {open && (
        <div style={{ padding: "0 18px 16px", borderTop: "1px solid rgba(13,27,62,0.06)" }}>
          <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.65)", lineHeight: 1.7, margin: "14px 0 0" }}>
            {text.split("\n\n").map((para, i, arr) => (
              <span key={i}>{para}{i < arr.length - 1 && <><br /><br /></>}</span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}

function ExampleSearchesSection({ examples, onSelect }: { examples: ExampleQuery[]; onSelect: (ex: ExampleQuery) => void }) {
  return (
    <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden" }}>
      <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(13,27,62,0.07)", display: "flex", alignItems: "center", gap: 8 }}>
        <Sparkles size={14} color={C.teal} />
        <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 700, color: C.navy, margin: 0, flex: 1 }}>Example Searches</h2>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.35)" }}>{examples.length} examples</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {examples.map((ex, i) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => onSelect(ex)}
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
              Example Search {i + 1}
            </span>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, margin: "6px 0 10px", lineHeight: 1.45 }}>
              {ex.query}
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, color: "rgba(13,27,62,0.4)", fontWeight: 500 }}>Related Documents:</span>
              {ex.relatedDocuments.map((doc) => {
                const jd = JURISDICOES_DISPONIVEIS.find((x) => x.label === doc);
                return (
                  <span
                    key={doc}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 10,
                      color: jd?.color ?? C.teal,
                      backgroundColor: `${jd?.color ?? C.teal}12`,
                      borderRadius: 4,
                      padding: "1px 6px",
                      fontWeight: 600,
                    }}
                  >
                    {jd?.flag && <span style={{ fontSize: 10, lineHeight: 1 }} role="img" aria-label={jd.desc}>{jd.flag}</span>}
                    {doc}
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

function HistoricoPanel({ items, onRestore, collapsed, onToggle }: { items: HistoricoItem[]; onRestore: (q: string) => void; collapsed: boolean; onToggle: () => void }) {
  if (collapsed) {
    return (
      <button
        onClick={onToggle}
        aria-label="Expand query history"
        style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, padding: "14px 10px", cursor: "pointer", alignSelf: "flex-start", position: "sticky", top: 24, minWidth: 44 }}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
      >
        <PanelRightOpen size={18} color={C.teal} />
        <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 10, color: "rgba(13,27,62,0.45)", writingMode: "vertical-rl", transform: "rotate(180deg)" }}>History</span>
      </button>
    );
  }

  return (
    <div style={{ width: 300, flexShrink: 0, display: "flex", flexDirection: "column", gap: 0, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, overflow: "hidden", alignSelf: "flex-start", position: "sticky", top: 24 }}>
      <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(13,27,62,0.07)", display: "flex", alignItems: "center", gap: 8 }}>
        <Clock size={14} color={C.teal} />
        <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 700, color: C.navy, margin: 0, flex: 1 }}>History</h2>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.35)" }}>{items.length} queries</span>
        <button onClick={onToggle} aria-label="Collapse history" title="Collapse history to focus on results"
          style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "flex", borderRadius: 4 }}
          onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
          onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
          <PanelRightClose size={15} color="rgba(13,27,62,0.4)" />
        </button>
      </div>

      <div>
        {items.map((h, i) => (
          <div key={h.id} style={{ padding: "12px 16px", borderBottom: i < items.length - 1 ? "1px solid rgba(13,27,62,0.05)" : "none" }}>
            <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: C.navy, margin: "0 0 6px", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as const, overflow: "hidden" }}>
              {h.query}
            </p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {h.jurisdicoes.map((j) => {
                  const jd = JURISDICOES_DISPONIVEIS.find((x) => x.label === j);
                  return (
                    <span key={j} style={{ display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: jd?.color ?? C.teal, backgroundColor: `${jd?.color ?? C.teal}12`, borderRadius: 4, padding: "1px 6px", fontWeight: 600 }}>
                      {jd?.flag && <span style={{ fontSize: 10, lineHeight: 1 }} role="img" aria-label={jd.desc}>{jd.flag}</span>}{j}
                    </span>
                  );
                })}
              </div>
              <button onClick={() => onRestore(h.query)}
                style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "none", border: "none", cursor: "pointer", color: C.teal, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, fontWeight: 500, padding: "3px 6px", borderRadius: 5, flexShrink: 0 }}
                aria-label={`Restore query: ${h.query}`}
                onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
                onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                <RotateCcw size={10} />Restore
              </button>
            </div>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "rgba(13,27,62,0.3)" }}>{h.data}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const INITIAL_JURISDICOES = DEFAULT_DOCUMENT_IDS;

export function ConsultarNormas({
  initialQuery, backLabel, onBack, onGoToComparativos,
}: {
  initialQuery?: string;
  backLabel?: string;
  onBack?: () => void;
  onGoToComparativos?: () => void;
} = {}) {
  const [query, setQuery] = useState(initialQuery ?? "");
  const [jurisdicoes, setJurisdicoes] = useState<string[]>(INITIAL_JURISDICOES);
  const [variant, setVariant] = useState<Variant>("idle");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [showComparison, setShowComparison] = useState(false);
  const [resultCitations, setResultCitations] = useState<Citacao[]>(CITACOES);
  const [resultFontes, setResultFontes] = useState(FONTES_RACIOCINIO);
  const [historico, setHistorico] = useState<HistoricoItem[]>(() => loadHistorico());
  const [helpOpen, setHelpOpen] = useState(false);
  const [historicoCollapsed, setHistoricoCollapsed] = useState(false);
  const [pendingCount, setPendingCount] = useState(() => loadPendingCitations().length);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const loadingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeJurs = JURISDICOES_DISPONIVEIS.filter((j) => jurisdicoes.includes(j.id));
  const refreshPending = useCallback(() => setPendingCount(loadPendingCitations().length), []);

  useEffect(() => {
    return () => {
      if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (variant === "result" || variant === "loading") {
      setHistoricoCollapsed(true);
    } else if (variant === "idle") {
      setHistoricoCollapsed(false);
    }
  }, [variant]);

  const handleCancelLoading = useCallback(() => {
    if (loadingTimerRef.current) {
      clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
    setVariant("idle");
  }, []);

  async function handleSubmit() {
    if (!query.trim() || variant === "loading") return;
    const trimmed = query.trim();
    setSubmittedQuery(trimmed);

    const needsCompare = isComparisonQuery(trimmed, jurisdicoes);
    setShowComparison(needsCompare);

    const jursAtSubmit = [...jurisdicoes];
    const labelsAtSubmit = JURISDICOES_DISPONIVEIS.filter((j) => jursAtSubmit.includes(j.id)).map((j) => j.label);

    setVariant("loading");
    if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);

    try {
      const result = await normasApi.query(trimmed, jursAtSubmit);
      const citations: Citacao[] = result.citations.map((c) => ({
        id: c.id,
        jurisdicao: c.jurisdicao,
        artigo: c.artigo,
        indexado: "RAG",
        trecho: c.trecho,
        confianca: c.confianca as "alta" | "parcial",
        url: "",
      }));
      setResultCitations(citations.length > 0 ? citations : getCitationsForQuery(trimmed, jursAtSubmit));
      setResultFontes(result.reasoning + "\n\n" + result.answer);
      const histItem: HistoricoItem = {
        id: `h-${Date.now()}`,
        query: trimmed,
        jurisdicoes: labelsAtSubmit,
        data: formatToday(),
      };
      saveHistoricoItem(histItem);
      setHistorico(loadHistorico());
      setVariant(citations.length === 0 ? "empty" : "result");
    } catch {
      const citations = getCitationsForQuery(trimmed, jursAtSubmit);
      setResultCitations(citations);
      setResultFontes(getFontesForQuery(trimmed, citations.length));
      setVariant(citations.length === 0 ? "empty" : "result");
    }
    loadingTimerRef.current = null;
  }

  function handleRestore(q: string) {
    setQuery(q);
    setVariant("idle");
    textareaRef.current?.focus();
  }

  function handleExampleSelect(ex: ExampleQuery) {
    setQuery(ex.query);
    if (ex.documentIds.length > 0) {
      setJurisdicoes(ex.documentIds);
    }
    setVariant("idle");
    textareaRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  }

  const loadingJurLabels = activeJurs.map((j) => j.label).join(", ");
  const isMobile = useIsMobile();

  const loadingBanner = (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", backgroundColor: "rgba(10,147,150,0.07)", border: "1px solid rgba(10,147,150,0.25)", borderRadius: 10 }}>
      <Loader2 size={18} color={C.teal} style={{ animation: "spin 1s linear infinite", flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, color: C.navy, fontWeight: 600, margin: "0 0 2px" }}>
          Querying {loadingJurLabels}…
        </p>
        <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.5)", margin: 0 }}>
          Cross-referencing normative provisions and verifying citations
        </p>
      </div>
      <button
        onClick={handleCancelLoading}
        style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 5, backgroundColor: C.white, color: "rgba(13,27,62,0.6)", border: "1px solid rgba(13,27,62,0.14)", borderRadius: 8, padding: "8px 14px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, cursor: "pointer", minHeight: 36 }}
        onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
        onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
      >
        <X size={14} />Cancel
      </button>
    </div>
  );

  const pendingBanner = pendingCount > 0 && onGoToComparativos ? (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", backgroundColor: "rgba(10,147,150,0.07)", border: "1px solid rgba(10,147,150,0.22)", borderRadius: 8, marginBottom: 14 }}>
      <GitCompare size={15} color={C.teal} />
      <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, flex: 1 }}>
        {pendingCount} citation{pendingCount > 1 ? "s" : ""} in pending comparison
      </span>
      <button onClick={onGoToComparativos}
        style={{ background: "none", border: "none", color: C.teal, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}>
        View comparisons
      </button>
    </div>
  ) : null;

  const resultExtras = (
    <>
      <InterpretGuide title="How to interpret results" items={INTERPRET_NORMAS} />
      {showComparison && <ComparacaoEstruturada />}
    </>
  );

  if (isMobile) {
    return (
      <div style={{ minHeight: "100%", backgroundColor: C.surface, padding: "0 0 48px" }}>
        {/* Sticky search area */}
        <div style={{ position: "sticky", top: 0, zIndex: 10, backgroundColor: C.white, borderBottom: "1px solid rgba(13,27,62,0.09)", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
          <PageNavBar onBack={onBack} backLabel={backLabel} onHelp={() => setHelpOpen(true)} />
          {pendingBanner}
          <div style={{ backgroundColor: C.surface, border: "1.5px solid rgba(13,27,62,0.12)", borderRadius: 10, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px" }}>
              <Search size={15} color={C.teal} />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); if (variant !== "idle") setVariant("idle"); }}
                onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
                placeholder="Describe your question about norms…"
                style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: C.navy }}
                aria-label="Norm query field"
              />
              {query && (
                <button onClick={() => setQuery("")} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex" }} aria-label="Clear">
                  <X size={14} color="rgba(13,27,62,0.4)" />
                </button>
              )}
            </div>
            <div style={{ borderTop: "1px solid rgba(13,27,62,0.06)", padding: "8px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {activeJurs.map((j) => (
                  <span key={j.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: j.color, backgroundColor: `${j.color}12`, borderRadius: 4, padding: "2px 7px", fontWeight: 600 }}>
                    <span style={{ fontSize: 11, lineHeight: 1 }} role="img" aria-label={j.desc}>{j.flag}</span>{j.label}
                  </span>
                ))}
              </div>
              <button
                onClick={handleSubmit}
                disabled={!query.trim() || variant === "loading"}
                style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: !query.trim() ? "rgba(13,27,62,0.1)" : C.teal, color: !query.trim() ? "rgba(13,27,62,0.35)" : C.white, border: "none", borderRadius: 7, padding: "7px 14px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 36 }}
                onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
                onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
              >
                {variant === "loading" ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <Search size={13} />}
                Search
              </button>
            </div>
          </div>
        </div>

        {/* Content area */}
        <div style={{ padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 12 }}>
          {variant === "idle" && (
            <ExampleSearchesSection examples={EXAMPLE_QUERIES} onSelect={handleExampleSelect} />
          )}

          {variant === "loading" && loadingBanner}

          {variant === "result" && (
            <>
              <div style={{ padding: "12px 14px", backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, display: "flex", alignItems: "flex-start", gap: 10 }}>
                <Search size={14} color={C.teal} style={{ flexShrink: 0, marginTop: 2 }} />
                <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, margin: 0, fontWeight: 600, lineHeight: 1.4, flex: 1 }}>{submittedQuery}</p>
                <button onClick={() => setVariant("idle")}
                  style={{ background: "none", border: "1px solid rgba(13,27,62,0.12)", borderRadius: 6, padding: "4px 9px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: "rgba(13,27,62,0.5)", cursor: "pointer", flexShrink: 0, minHeight: 32 }}
                  onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
                  onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                  New
                </button>
              </div>
              {resultExtras}
              {resultCitations.map((c) => <CitacaoCard key={c.id} c={c} onPendingChange={refreshPending} />)}
              <FontesRaciocinio text={resultFontes} sourceCount={resultCitations.length} />
            </>
          )}

          {variant === "empty" && (
            <div style={{ padding: "40px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", backgroundColor: "rgba(13,27,62,0.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <BookOpen size={24} color="rgba(13,27,62,0.25)" />
              </div>
              <p style={{ fontFamily: "'DM Serif Display', serif", fontSize: 18, color: "rgba(13,27,62,0.55)", margin: "0 0 6px", fontWeight: 400 }}>No citations found</p>
              <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.4)", margin: 0, lineHeight: 1.55 }}>
                Rephrase your query or expand the active jurisdictions.
              </p>
              <button onClick={() => setVariant("idle")}
                style={{ backgroundColor: C.teal, color: C.white, border: "none", borderRadius: 8, padding: "10px 20px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 44 }}
                onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
                onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                Rephrase query
              </button>
            </div>
          )}
        </div>
        <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} title="Help — Search Norms" faq={FAQ_NORMAS} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100%", backgroundColor: C.surface, padding: "28px 32px 48px" }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <PageNavBar onBack={onBack} backLabel={backLabel} onHelp={() => setHelpOpen(true)} />
        {pendingBanner}
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: C.navy, margin: "0 0 4px", fontWeight: 400 }}>Search Norms</h1>
        <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.45)", margin: 0 }}>
          Query normative provisions across multiple jurisdictions with AI support — answers with verifiable citations
        </p>
      </div>

      <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
        {/* ── Main column ─────────────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Input card */}
          <div style={{ backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 12, overflow: "visible", boxShadow: "0 2px 8px rgba(13,27,62,0.04)" }}>
            <div style={{ padding: "18px 18px 12px" }}>
              <textarea
                ref={textareaRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); if (variant !== "idle") setVariant("idle"); }}
                onKeyDown={handleKeyDown}
                placeholder="Describe your question or compare norms…"
                rows={4}
                style={{ width: "100%", resize: "none", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 15, color: C.navy, border: "none", outline: "none", lineHeight: 1.6, backgroundColor: "transparent", boxSizing: "border-box", padding: 0 }}
                aria-label="Norm query field"
              />
            </div>

            {/* Jurisdições */}
            <div style={{ padding: "10px 18px", borderTop: "1px solid rgba(13,27,62,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
                <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11.5, color: "rgba(13,27,62,0.4)", fontWeight: 500, flexShrink: 0 }}>Jurisdictions:</span>
                {activeJurs.map((j) => (
                  <JurisdicaoChip key={j.id} j={j} onRemove={() => setJurisdicoes((prev) => prev.filter((x) => x !== j.id))} />
                ))}
                <AddJurisdicaoMenu active={jurisdicoes} onAdd={(j) => setJurisdicoes((prev) => [...prev, j.id])} />
              </div>

              {/* Submit */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "rgba(13,27,62,0.3)" }}>⌘ Enter</span>
                <button onClick={handleSubmit}
                  disabled={!query.trim() || variant === "loading"}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7, backgroundColor: !query.trim() || variant === "loading" ? "rgba(13,27,62,0.1)" : C.teal, color: !query.trim() || variant === "loading" ? "rgba(13,27,62,0.3)" : C.white, border: "none", borderRadius: 8, padding: "9px 20px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, fontWeight: 500, cursor: !query.trim() || variant === "loading" ? "not-allowed" : "pointer", minHeight: 40, transition: "background 0.15s" }}
                  onFocus={(e) => { if (query.trim()) { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; } }}
                  onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                  <Search size={14} />Search
                </button>
              </div>
            </div>
          </div>

          {/* ── Variante 1: Processando ─────────────────────────────────── */}
          {variant === "loading" && loadingBanner}

          {/* ── Variante 2: Resultado ───────────────────────────────────── */}
          {variant === "result" && (
            <>
              {/* Query exibida */}
              <div style={{ padding: "13px 16px", backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, display: "flex", alignItems: "flex-start", gap: 10 }}>
                <Search size={15} color={C.teal} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: C.navy, margin: "0 0 4px", fontWeight: 600, lineHeight: 1.4 }}>{submittedQuery}</p>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {activeJurs.map((j) => (
                      <span key={j.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: j.color, backgroundColor: `${j.color}12`, borderRadius: 4, padding: "1px 6px", fontWeight: 600 }}>
                        <span style={{ fontSize: 11, lineHeight: 1 }} role="img" aria-label={j.desc}>{j.flag}</span>{j.label}
                      </span>
                    ))}
                  </div>
                </div>
                <button onClick={() => { setVariant("idle"); }}
                  style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "1px solid rgba(13,27,62,0.12)", borderRadius: 6, padding: "5px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, color: "rgba(13,27,62,0.5)", cursor: "pointer", flexShrink: 0, minHeight: 32 }}
                  onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
                  onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                  <Search size={11} />New query
                </button>
              </div>

              {resultExtras}

              {/* Citações */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {resultCitations.map((c) => <CitacaoCard key={c.id} c={c} onPendingChange={refreshPending} />)}
              </div>

              <FontesRaciocinio text={resultFontes} sourceCount={resultCitations.length} />
            </>
          )}

          {/* ── Variante 3: Sem fonte ───────────────────────────────────── */}
          {variant === "empty" && (
            <>
              {/* Query exibida */}
              <div style={{ padding: "13px 16px", backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.09)", borderRadius: 10, display: "flex", alignItems: "flex-start", gap: 10 }}>
                <Search size={15} color="rgba(13,27,62,0.3)" style={{ flexShrink: 0, marginTop: 2 }} />
                <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, color: "rgba(13,27,62,0.55)", margin: 0, flex: 1 }}>{submittedQuery}</p>
                <button onClick={() => setVariant("idle")}
                  style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "1px solid rgba(13,27,62,0.12)", borderRadius: 6, padding: "5px 10px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12, color: "rgba(13,27,62,0.5)", cursor: "pointer", flexShrink: 0, minHeight: 32 }}
                  onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
                  onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                  New query
                </button>
              </div>

              <div style={{ padding: "40px 24px", backgroundColor: "rgba(13,27,62,0.03)", border: "1px dashed rgba(13,27,62,0.15)", borderRadius: 12, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <div style={{ width: 52, height: 52, borderRadius: "50%", backgroundColor: "rgba(13,27,62,0.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <BookOpen size={24} color="rgba(13,27,62,0.25)" />
                </div>
                <div>
                  <p style={{ fontFamily: "'DM Serif Display', serif", fontSize: 18, color: "rgba(13,27,62,0.55)", margin: "0 0 6px", fontWeight: 400 }}>No verifiable citations found</p>
                  <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13.5, color: "rgba(13,27,62,0.4)", margin: 0, maxWidth: 440, lineHeight: 1.55 }}>
                    We could not find verifiable excerpts to answer with confidence. Rephrase your query or expand the active jurisdictions to increase search coverage.
                  </p>
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                  <button onClick={() => { setVariant("idle"); textareaRef.current?.focus(); }}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: C.teal, color: C.white, border: "none", borderRadius: 8, padding: "9px 18px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, fontWeight: 500, cursor: "pointer", minHeight: 40 }}
                    onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
                    onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                    Rephrase query
                  </button>
                  <button onClick={() => setJurisdicoes(JURISDICOES_DISPONIVEIS.map((j) => j.id))}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: C.white, color: "rgba(13,27,62,0.6)", border: "1px solid rgba(13,27,62,0.14)", borderRadius: 8, padding: "9px 18px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 13, cursor: "pointer", minHeight: 40 }}
                    onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "2px"; }}
                    onBlur={(e) => { e.currentTarget.style.outline = "none"; }}>
                    <Plus size={13} />Expand jurisdictions
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Example searches — idle state */}
          {variant === "idle" && (
            <>
              <ExampleSearchesSection examples={EXAMPLE_QUERIES} onSelect={handleExampleSelect} />
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {EXAMPLE_QUERIES.slice(0, 3).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleExampleSelect(ex)}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, backgroundColor: C.white, border: "1px solid rgba(13,27,62,0.11)", borderRadius: 8, padding: "8px 13px", fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, color: "rgba(13,27,62,0.55)", cursor: "pointer", minHeight: 36 }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.teal; e.currentTarget.style.color = C.teal; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(13,27,62,0.11)"; e.currentTarget.style.color = "rgba(13,27,62,0.55)"; }}
                    onFocus={(e) => { e.currentTarget.style.outline = `2px solid ${C.teal}`; e.currentTarget.style.outlineOffset = "1px"; }}
                    onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
                  >
                    <Search size={11} />{ex.query}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Histórico ──────────────────────────────────────────────── */}
        <HistoricoPanel
          items={historico}
          onRestore={handleRestore}
          collapsed={historicoCollapsed}
          onToggle={() => setHistoricoCollapsed((v) => !v)}
        />
      </div>

      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} title="Help — Search Norms" faq={FAQ_NORMAS} />

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
