/** Norms and references with documents indexed in backend/documents/ */
export interface DocumentRef {
  id: string;
  label: string;
  desc: string;
  color: string;
  flag: string;
}

export const AVAILABLE_DOCUMENTS: DocumentRef[] = [
  { id: "lgpd", label: "LGPD", desc: "General Data Protection Law — Brazil", color: "#2563eb", flag: "🇧🇷" },
  { id: "ley21719", label: "Ley 21.719", desc: "Personal data protection — Chile", color: "#dc2626", flag: "🇨🇱" },
  { id: "ley1581", label: "Ley 1581", desc: "Ley 1581 + Decree 1377 — Data protection — Colombia", color: "#f59e0b", flag: "🇨🇴" },
  { id: "lfpdppp", label: "LFPDPPP", desc: "Federal Data Protection Law — Mexico", color: "#059669", flag: "🇲🇽" },
];

export const AVAILABLE_DOCUMENT_IDS = new Set(AVAILABLE_DOCUMENTS.map((d) => d.id));

export const JURISDICTION_LABEL_COLORS: Record<string, string> = Object.fromEntries(
  AVAILABLE_DOCUMENTS.map((d) => [d.label, d.color]),
);

export function filterValidDocumentIds(ids: string[]): string[] {
  return ids.filter((id) => AVAILABLE_DOCUMENT_IDS.has(id));
}

export function documentById(id: string): DocumentRef | undefined {
  return AVAILABLE_DOCUMENTS.find((d) => d.id === id);
}

export const DEFAULT_DOCUMENT_IDS = AVAILABLE_DOCUMENTS.map((d) => d.id);
