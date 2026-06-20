"""Pipeline seguro unificado para consultas RAG + LLM."""

from dataclasses import dataclass, field

from app.rag.retriever import build_secure_context_string, search_context
from app.security.audit import log_blocked_request, log_output_sanitized
from app.security.guardrails import SAFE_REJECTION_MESSAGE, analyze_input
from app.services.llm import generate_answer_secure


@dataclass
class SecureQueryResult:
    answer: str
    sources: list[dict] = field(default_factory=list)
    blocked: bool = False
    threat_type: str | None = None
    security_note: str | None = None


async def process_secure_query(
    query: str,
    *,
    user_id: int | None = None,
    endpoint: str = "unknown",
    jurisdictions: list[str] | None = None,
    n_results: int = 5,
) -> SecureQueryResult:
    """Processa consulta com guardrails de entrada, RAG e saída."""
    input_result = analyze_input(query)
    if not input_result.allowed:
        log_blocked_request(endpoint, user_id, query, input_result)
        return SecureQueryResult(
            answer=input_result.message or SAFE_REJECTION_MESSAGE,
            sources=[],
            blocked=True,
            threat_type=input_result.primary_threat.value,
            security_note="Input blocked by security guardrail.",
        )

    sanitized_query = input_result.sanitized_text
    citations, blocked_rag = search_context(
        sanitized_query,
        jurisdictions=jurisdictions,
        n_results=n_results,
        endpoint=endpoint,
        user_id=user_id,
    )

    context = build_secure_context_string(citations)
    answer, output_result = await generate_answer_secure(sanitized_query, context)

    if not output_result.allowed:
        log_output_sanitized(endpoint, user_id, output_result)
        return SecureQueryResult(
            answer=output_result.sanitized_text,
            sources=citations,
            blocked=True,
            threat_type=output_result.primary_threat.value,
            security_note="Response sanitized due to detected leakage.",
        )

    security_note = None
    if input_result.threats:
        security_note = "Query processed with a low-severity security alert."
    if blocked_rag > 0:
        security_note = (
            f"{blocked_rag} document excerpt(s) blocked due to suspicious content."
        )

    return SecureQueryResult(
        answer=answer,
        sources=citations,
        blocked=False,
        threat_type=input_result.primary_threat.value if input_result.threats else None,
        security_note=security_note,
    )
