const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// ─── Normas ───────────────────────────────────────────────────────────────────

export interface NormasResponse {
  answer: string;
  citations: { id: string; jurisdicao: string; artigo: string; trecho: string; confianca: string; score: number }[];
  reasoning: string;
}

export const normasApi = {
  query: (query: string, jurisdicoes: string[] = []) =>
    request<NormasResponse>("/normas/query", {
      method: "POST",
      body: JSON.stringify({ query, jurisdicoes }),
    }),
};
