import httpx
from openai import OpenAI

from app.config import get_settings
from app.security.guardrails import GuardrailResult, ThreatSeverity, SAFE_REJECTION_MESSAGE, validate_output
from app.security.prompts import SYSTEM_PROMPT, build_secure_prompt

settings = get_settings()


async def generate_with_ollama(prompt: str) -> str | None:
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{settings.ollama_base_url}/api/generate",
                json={
                    "model": settings.ollama_model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.3, "num_predict": 1024},
                },
            )
            if response.status_code == 200:
                return response.json().get("response", "").strip()
    except Exception:
        pass
    return None


async def generate_with_openai(user_content: str) -> str | None:
    if not settings.openai_api_key:
        return None
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
            temperature=0.3,
            max_tokens=1024,
        )
        return response.choices[0].message.content.strip()
    except Exception:
        return None


def _build_user_content(question: str, context: str) -> str:
    """Conteúdo do usuário para OpenAI (system já separado)."""
    from app.security.prompts import RAG_CONTEXT_FOOTER, RAG_CONTEXT_HEADER, USER_QUERY_FOOTER, USER_QUERY_HEADER

    return (
        f"{RAG_CONTEXT_HEADER}\n\n{context}\n\n{RAG_CONTEXT_FOOTER}\n\n"
        f"{USER_QUERY_HEADER}\n{question}\n{USER_QUERY_FOOTER}\n\n"
        "Based EXCLUSIVELY on the system rules and the regulatory context above, "
        "answer the user's question."
    )


async def generate_answer_secure(question: str, context: str) -> tuple[str, GuardrailResult]:
    """Gera resposta com prompt seguro e validação de saída."""
    prompt = build_secure_prompt(context, question)
    user_content = _build_user_content(question, context)

    answer = await generate_with_ollama(prompt)
    if not answer:
        answer = await generate_with_openai(user_content)

    if not answer:
        fallback = (
            "Unable to generate an AI response at this time. "
            "Check that Ollama is running or configure your OpenAI API key."
        )
        return fallback, GuardrailResult(
            allowed=True,
            severity=ThreatSeverity.NONE,
            sanitized_text=fallback,
        )

    output_result = validate_output(answer)
    return output_result.sanitized_text, output_result
