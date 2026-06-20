import raw from "./exampleQueries.json";
import { filterValidDocumentIds } from "./documentsCatalog";

export interface ExampleQuery {
  id: string;
  query: string;
  relatedDocuments: string[];
  documentIds: string[];
}

export const EXAMPLE_QUERIES: ExampleQuery[] = (raw.examples as ExampleQuery[]).map((ex) => ({
  ...ex,
  documentIds: filterValidDocumentIds(ex.documentIds),
}));
