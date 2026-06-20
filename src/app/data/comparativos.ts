import { AVAILABLE_DOCUMENTS } from "./documentsCatalog";
import { buildDemoComparativos } from "./comparisonExamplesSeed";

export type CellStatus = "Required" | "Allowed" | "Not addressed" | "Conflict" | "Equivalent";

export interface JurisdicaoRef {
  id: string;
  label: string;
  color: string;
}

export interface ComparativoCell {
  trecho: string;
  artigo: string;
  status: CellStatus;
}

export interface ComparativoTema {
  id: string;
  tema: string;
  conflito?: boolean;
  cells: Record<string, ComparativoCell>;
}

export interface Comparativo {
  id: string;
  nome: string;
  jurisdicoes: JurisdicaoRef[];
  data: string;
  autor: string;
  temas: ComparativoTema[];
}

export interface PendingCitation {
  citationId: string;
  jurisdicaoId: string;
  jurisdicao: string;
  artigo: string;
  trecho: string;
}

const STORAGE_KEY = "riskgov_comparativos";
const PENDING_KEY = "riskgov_comparativos_pending";
const STORAGE_VERSION_KEY = "riskgov_comparativos_v";
const STORAGE_VERSION = 6;

export const JURISDICTION_CATALOG: JurisdicaoRef[] = AVAILABLE_DOCUMENTS.map((d) => ({
  id: d.id,
  label: d.label,
  color: d.color,
}));

function cell(trecho: string, artigo: string, status: CellStatus): ComparativoCell {
  return { trecho, artigo, status };
}

function na(): ComparativoCell {
  return { trecho: "The framework does not directly address this topic.", artigo: "—", status: "Not addressed" };
}

function jur(id: string): JurisdicaoRef {
  return JURISDICTION_CATALOG.find((j) => j.id === id) ?? { id, label: id, color: "#0D1B3E" };
}

const SEED_COMPARATIVOS: Comparativo[] = buildDemoComparativos();

export function formatToday(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export function countConflitos(cmp: Comparativo): number {
  return cmp.temas.filter((t) => t.conflito).length;
}

function initStorage(): Comparativo[] {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_COMPARATIVOS));
  localStorage.setItem(STORAGE_VERSION_KEY, String(STORAGE_VERSION));
  return SEED_COMPARATIVOS;
}

export function loadComparativos(): Comparativo[] {
  try {
    const version = localStorage.getItem(STORAGE_VERSION_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || version !== String(STORAGE_VERSION)) {
      return initStorage();
    }
    const parsed = JSON.parse(raw) as Comparativo[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : initStorage();
  } catch {
    return initStorage();
  }
}

function saveAll(list: Comparativo[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  localStorage.setItem(STORAGE_VERSION_KEY, String(STORAGE_VERSION));
}

function nextComparativoId(list: Comparativo[]): string {
  const maxNum = list.reduce((max, c) => {
    const m = c.id.match(/^cmp-(\d+)$/i);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);
  return `cmp-${String(maxNum + 1).padStart(3, "0")}`;
}

export function defaultSelectedJurisdicaoIds(): string[] {
  const catalogIds = JURISDICTION_CATALOG.map((j) => j.id);
  return catalogIds.slice(0, 2);
}

export function getComparativo(id: string): Comparativo | undefined {
  return loadComparativos().find((c) => c.id === id);
}

export function createComparativo(input: {
  nome: string;
  jurisdicaoIds: string[];
  autor?: string;
  temas?: ComparativoTema[];
}): Comparativo {
  const list = loadComparativos();
  const id = nextComparativoId(list);
  const jurisdicoes = input.jurisdicaoIds.map(jur);
  const emptyCells = Object.fromEntries(
    jurisdicoes.map((j) => [j.id, { trecho: "To be defined — add citations or edit manually.", artigo: "—", status: "Not addressed" as CellStatus }])
  );
  const cmp: Comparativo = {
    id,
    nome: input.nome.trim(),
    jurisdicoes,
    data: formatToday(),
    autor: input.autor ?? loadUserAutor(),
    temas: input.temas && input.temas.length > 0 ? input.temas : [{
      id: `t-${Date.now()}`,
      tema: "Main topic",
      cells: emptyCells,
    }],
  };
  saveAll([cmp, ...list]);
  return cmp;
}

function loadUserAutor(): string {
  return "User";
}

export function updateComparativo(id: string, patch: Partial<Pick<Comparativo, "nome" | "temas" | "jurisdicoes">>): Comparativo | undefined {
  const list = loadComparativos();
  const idx = list.findIndex((c) => c.id === id);
  if (idx < 0) return undefined;
  list[idx] = { ...list[idx], ...patch, data: formatToday() };
  saveAll(list);
  return list[idx];
}

export function deleteComparativo(id: string): boolean {
  const list = loadComparativos();
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return false;
  saveAll(next);
  return true;
}

export function duplicateComparativo(id: string): Comparativo | undefined {
  const original = getComparativo(id);
  if (!original) return undefined;
  const copy = createComparativo({
    nome: `${original.nome} (copy)`,
    jurisdicaoIds: original.jurisdicoes.map((j) => j.id),
    temas: original.temas.map((t) => ({
      ...t,
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cells: { ...t.cells },
    })),
  });
  return copy;
}

export function addTemaFromCitation(cmpId: string, citation: PendingCitation): Comparativo | undefined {
  const cmp = getComparativo(cmpId);
  if (!cmp) return undefined;

  const jurRef = jur(citation.jurisdicaoId);
  if (!cmp.jurisdicoes.some((j) => j.id === jurRef.id)) {
    cmp.jurisdicoes = [...cmp.jurisdicoes, jurRef];
  }

  const temaNome = `${citation.artigo} — ${citation.jurisdicao}`;
  const existing = cmp.temas.find((t) => t.tema === temaNome);
  const newCell: ComparativoCell = {
    trecho: citation.trecho,
    artigo: citation.artigo,
    status: "Required",
  };

  let temas: ComparativoTema[];
  if (existing) {
    temas = cmp.temas.map((t) =>
      t.id === existing.id ? { ...t, cells: { ...t.cells, [citation.jurisdicaoId]: newCell } } : t
    );
  } else {
    const cells: Record<string, ComparativoCell> = {};
    cmp.jurisdicoes.forEach((j) => {
      cells[j.id] = j.id === citation.jurisdicaoId
        ? newCell
        : { trecho: "Awaiting citation from this jurisdiction.", artigo: "—", status: "Not addressed" };
    });
    temas = [...cmp.temas, { id: `t-${Date.now()}`, tema: temaNome, cells }];
  }

  return updateComparativo(cmpId, { temas, jurisdicoes: cmp.jurisdicoes });
}

export function loadPendingCitations(): PendingCitation[] {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PendingCitation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePendingCitations(list: PendingCitation[]): void {
  localStorage.setItem(PENDING_KEY, JSON.stringify(list));
}

export function isPendingCitation(citationId: string): boolean {
  return loadPendingCitations().some((c) => c.citationId === citationId);
}

export function togglePendingCitation(citation: PendingCitation): boolean {
  const list = loadPendingCitations();
  const idx = list.findIndex((c) => c.citationId === citation.citationId);
  if (idx >= 0) {
    list.splice(idx, 1);
    savePendingCitations(list);
    return false;
  }
  list.push(citation);
  savePendingCitations(list);
  return true;
}

export function createComparativoFromPending(nome: string, jurisdicaoIds: string[]): Comparativo | null {
  const pending = loadPendingCitations();
  if (pending.length === 0) return null;

  const ids = new Set(jurisdicaoIds);
  pending.forEach((p) => ids.add(p.jurisdicaoId));

  let cmp: Comparativo | undefined = createComparativo({ nome, jurisdicaoIds: [...ids] });
  for (const p of pending) {
    const updated = addTemaFromCitation(cmp.id, p);
    if (!updated) break;
    cmp = updated;
  }
  savePendingCitations([]);
  return cmp ?? null;
}

export function getComparativoShareLink(id: string): string {
  return `${window.location.origin}${window.location.pathname}#comparativo/${id}`;
}

export function parseComparativoHash(): string | null {
  const match = window.location.hash.match(/^#comparativo\/(.+)$/);
  return match?.[1] ?? null;
}

export function exportComparativoMarkdown(cmp: Comparativo): string {
  const lines = [
    `# ${cmp.nome}`,
    ``,
    `**ID:** ${cmp.id.toUpperCase()}`,
    `**Jurisdictions:** ${cmp.jurisdicoes.map((j) => j.label).join(" · ")}`,
    `**Updated:** ${cmp.data} · ${cmp.autor}`,
    `**Conflicts:** ${countConflitos(cmp)}`,
    ``,
  ];

  cmp.temas.forEach((tema) => {
    lines.push(`## ${tema.tema}${tema.conflito ? " ⚠️ Conflict" : ""}`, "");
    cmp.jurisdicoes.forEach((j) => {
      const cell = tema.cells[j.id] ?? na();
      lines.push(`### ${j.label}`, "", `> ${cell.trecho}`, "", `- **Article:** ${cell.artigo}`, `- **Status:** ${cell.status}`, "");
    });
  });

  return lines.join("\n");
}

function downloadBlob(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportComparativoWord(cmp: Comparativo): void {
  const md = exportComparativoMarkdown(cmp);
  const html = `<html><head><meta charset="utf-8"><title>${cmp.nome}</title></head><body><pre style="font-family:Calibri,sans-serif;white-space:pre-wrap">${md.replace(/</g, "&lt;")}</pre></body></html>`;
  downloadBlob(`${cmp.id}-${slugify(cmp.nome)}.doc`, html, "application/msword");
}

export function exportComparativoPdf(cmp: Comparativo): void {
  const md = exportComparativoMarkdown(cmp);
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${cmp.nome}</title>
    <style>body{font-family:system-ui,sans-serif;padding:32px;max-width:900px;margin:0 auto;color:#0D1B3E}
    h1{font-size:22px} h2{font-size:16px;margin-top:24px;border-bottom:1px solid #ddd;padding-bottom:4px}
    h3{font-size:13px;color:#0A9396;margin-top:12px} blockquote{margin:8px 0;padding:8px 12px;background:#f4f8fb;border-left:3px solid #0A9396}
    @media print{body{padding:16px}}</style></head><body>`);
  win.document.write(`<h1>${cmp.nome}</h1><p><small>${cmp.id.toUpperCase()} · ${cmp.jurisdicoes.map((j) => j.label).join(" · ")} · ${cmp.data}</small></p>`);
  cmp.temas.forEach((tema) => {
    win.document.write(`<h2>${tema.tema}${tema.conflito ? " ⚠" : ""}</h2>`);
    cmp.jurisdicoes.forEach((j) => {
      const c = tema.cells[j.id] ?? na();
      win.document.write(`<h3>${j.label}</h3><blockquote>${c.trecho}</blockquote><p><small>${c.artigo} · ${c.status}</small></p>`);
    });
  });
  win.document.write("</body></html>");
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

function slugify(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function copyComparativoLink(id: string): Promise<void> {
  const link = getComparativoShareLink(id);
  await navigator.clipboard.writeText(link);
}
