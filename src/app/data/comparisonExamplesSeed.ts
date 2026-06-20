/**
 * Builds demo Comparativo records from LEGAL_COMPARISON_EXAMPLES.
 * Content is derived exclusively from documents in backend/documents/.
 */
import { LEGAL_COMPARISON_EXAMPLES } from "./demoExamples";
import { AVAILABLE_DOCUMENTS } from "./documentsCatalog";
import type { Comparativo, ComparativoCell, ComparativoTema, CellStatus, JurisdicaoRef } from "./comparativos";

const DEMO_TITLES: Record<string, string> = {
  "lc-01": "Automated credit decisions",
};

const DEMO_DATES = ["18/06/2026"];

function jur(id: string): JurisdicaoRef {
  const doc = AVAILABLE_DOCUMENTS.find((d) => d.id === id);
  return doc
    ? { id: doc.id, label: doc.label, color: doc.color }
    : { id, label: id, color: "#0D1B3E" };
}

function mkCell(trecho: string, artigo: string, status: CellStatus): ComparativoCell {
  return { trecho, artigo, status };
}

function extractArticle(text: string): string {
  const match = text.match(/(?:Arts?\.?\s*[\d\s–\-a-z]+(?:\([\d]+\))?|Article\s+[\d\s–\-a-z]+(?:\([\d]+\))?)/i);
  return match ? match[0].replace(/\s+/g, " ").trim() : "—";
}

function buildCellsForJurisdictions(
  jurisdicoes: JurisdicaoRef[],
  values: Record<string, ComparativoCell>,
): Record<string, ComparativoCell> {
  return Object.fromEntries(
    jurisdicoes.map((j) => [j.id, values[j.id] ?? mkCell("Not addressed in this comparison.", "—", "Not addressed")]),
  );
}

function exampleToComparativo(ex: (typeof LEGAL_COMPARISON_EXAMPLES)[number], index: number): Comparativo {
  const id = `cmp-demo-${String(index + 1).padStart(2, "0")}`;
  const jurisdicoes = ex.documentIds.map(jur);
  const [docA, docB] = ex.documentIds;
  const hasConflict = ex.mainDifference.trim().length > 0;
  const treatmentStatus: CellStatus = hasConflict ? "Conflict" : "Equivalent";

  const temas: ComparativoTema[] = [
    {
      id: "t1",
      tema: "Regulatory treatment",
      conflito: hasConflict,
      cells: buildCellsForJurisdictions(jurisdicoes, {
        [docA]: mkCell(ex.countryATreatment, extractArticle(ex.countryATreatment), treatmentStatus),
        [docB]: mkCell(ex.countryBTreatment, extractArticle(ex.countryBTreatment), treatmentStatus),
      }),
    },
    {
      id: "t2",
      tema: "Key regulatory difference",
      conflito: true,
      cells: buildCellsForJurisdictions(
        jurisdicoes,
        Object.fromEntries(jurisdicoes.map((j) => [j.id, mkCell(ex.mainDifference, "—", "Conflict")])),
      ),
    },
    {
      id: "t3",
      tema: "Compliance recommendation",
      cells: buildCellsForJurisdictions(
        jurisdicoes,
        Object.fromEntries(jurisdicoes.map((j) => [j.id, mkCell(ex.complianceRecommendation, "—", "Allowed")])),
      ),
    },
  ];

  return {
    id,
    nome: DEMO_TITLES[ex.id] ?? ex.scenario.slice(0, 72),
    jurisdicoes,
    data: DEMO_DATES[index] ?? "09/06/2026",
    autor: "Demo",
    temas,
  };
}

export function buildDemoComparativos(): Comparativo[] {
  return LEGAL_COMPARISON_EXAMPLES.map(exampleToComparativo);
}

export const EXAMPLE_TO_COMPARATIVO_ID: Record<string, string> = Object.fromEntries(
  LEGAL_COMPARISON_EXAMPLES.map((ex, i) => [ex.id, `cmp-demo-${String(i + 1).padStart(2, "0")}`]),
);

export function getDemoComparativoId(exampleId: string): string | undefined {
  return EXAMPLE_TO_COMPARATIVO_ID[exampleId];
}

export function getDemoExampleTitle(exampleId: string): string {
  return DEMO_TITLES[exampleId] ?? exampleId;
}
