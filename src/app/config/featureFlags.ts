/** Rotas ativas do MVP — conformidade. */
const ENABLED_ROOTS = new Set([
  "normas",
  "jurisdicoes",
]);

export const DEFAULT_ROUTE = "normas";

export function isRouteEnabled(routeId: string): boolean {
  const root = routeId.split("/")[0];
  return ENABLED_ROOTS.has(root);
}

export function resolveRoute(routeId: string): string {
  return isRouteEnabled(routeId) ? routeId : DEFAULT_ROUTE;
}
