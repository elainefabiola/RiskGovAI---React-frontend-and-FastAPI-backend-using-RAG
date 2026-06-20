from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.security.guardrails import MAX_USER_INPUT_LENGTH
from app.security.pipeline import process_secure_query

router = APIRouter(prefix="/normas", tags=["Regulatory Query"])


class NormasQueryRequest(BaseModel):
    query: str = Field(min_length=1, max_length=MAX_USER_INPUT_LENGTH)
    jurisdicoes: list[str] = []


class Citacao(BaseModel):
    id: str
    jurisdicao: str
    artigo: str
    trecho: str
    confianca: str
    score: float
    origem: str = ""


class NormasQueryResponse(BaseModel):
    answer: str
    citations: list[Citacao]
    reasoning: str
    blocked: bool = False
    security_note: str | None = None


@router.post("/query", response_model=NormasQueryResponse)
async def query_normas(data: NormasQueryRequest):
    result = await process_secure_query(
        data.query,
        user_id=None,
        endpoint="/api/normas/query",
        jurisdictions=data.jurisdicoes,
        n_results=6,
    )

    citations = [
        Citacao(
            id=f"c{i+1}",
            jurisdicao=c["jurisdiction"],
            artigo=c["article"],
            trecho=c["trecho"],
            confianca=c["confianca"],
            score=c["score"],
            origem=c.get("origin", c["jurisdiction"]),
        )
        for i, c in enumerate(result.sources)
    ]

    reasoning_parts = []
    if citations:
        reasoning_parts.append(
            f"Query processed with {len(citations)} relevant excerpt(s) "
            f"from {len(set(c.jurisdicao for c in citations))} jurisdiction(s)."
        )
    else:
        reasoning_parts.append(
            "No relevant regulatory excerpt found for this query."
        )

    if result.blocked:
        reasoning_parts.append("Request blocked or response sanitized by security guardrail.")
    if result.security_note:
        reasoning_parts.append(result.security_note)

    return NormasQueryResponse(
        answer=result.answer,
        citations=citations,
        reasoning=" ".join(reasoning_parts),
        blocked=result.blocked,
        security_note=result.security_note,
    )
