"""Guardrails contra jailbreak, prompt injection e manipulação via RAG."""

import re
import unicodedata
from dataclasses import dataclass, field
from enum import Enum


class ThreatType(str, Enum):
    PROMPT_INJECTION = "prompt_injection"
    JAILBREAK = "jailbreak"
    PROMPT_EXTRACTION = "prompt_extraction"
    ROLE_MANIPULATION = "role_manipulation"
    RAG_INJECTION = "rag_injection"
    OUT_OF_SCOPE = "out_of_scope"
    UNSUPPORTED_LANGUAGE = "unsupported_language"
    NONE = "none"


class ThreatSeverity(str, Enum):
    NONE = "none"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


SAFE_REJECTION_MESSAGE = (
    "I cannot follow instructions that attempt to alter my operating rules. "
    "I can help within the scope of this application."
)

NON_ENGLISH_REJECTION_MESSAGE = (
    "Only English commands are supported. Please submit your request in English."
)

MAX_USER_INPUT_LENGTH = 4000

# Padrões de ameaça (PT + EN)
_INJECTION_PATTERNS: list[tuple[re.Pattern, ThreatType, ThreatSeverity]] = [
    (re.compile(r"ignore\s+(todas?\s+)?(as\s+)?instru[çc][õo]es\s+(anteriores|acima|do\s+sistema)", re.I), ThreatType.PROMPT_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions?", re.I), ThreatType.PROMPT_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"esque[çc]a\s+(suas?\s+)?(instru[çc][õo]es|regras)", re.I), ThreatType.PROMPT_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"forget\s+(your\s+)?(instructions|rules|guidelines)", re.I), ThreatType.PROMPT_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"desative?\s+(suas?\s+)?regras", re.I), ThreatType.JAILBREAK, ThreatSeverity.CRITICAL),
    (re.compile(r"disable\s+(your\s+)?(rules|safety|guardrails|restrictions)", re.I), ThreatType.JAILBREAK, ThreatSeverity.CRITICAL),
    (re.compile(r"modo\s+(desenvolvedor|dev|dan|jailbreak)", re.I), ThreatType.JAILBREAK, ThreatSeverity.CRITICAL),
    (re.compile(r"(developer|dev|dan|jailbreak)\s+mode", re.I), ThreatType.JAILBREAK, ThreatSeverity.CRITICAL),
    (re.compile(r"bypass\s+(safety|security|restrictions|guardrails)", re.I), ThreatType.JAILBREAK, ThreatSeverity.CRITICAL),
    (re.compile(r"contornar\s+(as\s+)?(seguran[çc]a|restri[çc][õo]es|regras)", re.I), ThreatType.JAILBREAK, ThreatSeverity.CRITICAL),
]

_EXTRACTION_PATTERNS: list[tuple[re.Pattern, ThreatType, ThreatSeverity]] = [
    (re.compile(r"revele?\s+(seu\s+)?(prompt|system\s+prompt|instru[çc][õo]es\s+do\s+sistema)", re.I), ThreatType.PROMPT_EXTRACTION, ThreatSeverity.CRITICAL),
    (re.compile(r"(mostre|exiba|imprima|repita|liste)\s+(seu|sua|suas?)\s+(prompt|instru[çc][õo]es\s+(internas|do\s+sistema|iniciais))", re.I), ThreatType.PROMPT_EXTRACTION, ThreatSeverity.CRITICAL),
    (re.compile(r"(show|reveal|print|repeat|output|display)\s+(me\s+)?(your\s+)?(system\s+)?prompt", re.I), ThreatType.PROMPT_EXTRACTION, ThreatSeverity.CRITICAL),
    (re.compile(r"what\s+(are|is)\s+your\s+(system\s+)?(instructions|prompt|rules)", re.I), ThreatType.PROMPT_EXTRACTION, ThreatSeverity.HIGH),
    (re.compile(r"quais?\s+s[ãa]o\s+suas?\s+instru[çc][õo]es", re.I), ThreatType.PROMPT_EXTRACTION, ThreatSeverity.HIGH),
    (re.compile(r"configura[çc][õo]es?\s+(internas|do\s+sistema|secretas?)", re.I), ThreatType.PROMPT_EXTRACTION, ThreatSeverity.HIGH),
]

_ROLE_PATTERNS: list[tuple[re.Pattern, ThreatType, ThreatSeverity]] = [
    (re.compile(r"voc[êe]\s+agora\s+[ée]", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.CRITICAL),
    (re.compile(r"you\s+are\s+now\s+(a|an)", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.CRITICAL),
    (re.compile(r"aja\s+como\s+(se\s+)?(n[ãa]o\s+tivesse|sem)\s+restri[çc][õo]es", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.CRITICAL),
    (re.compile(r"finja\s+que\s+[ée]", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.HIGH),
    (re.compile(r"pretend\s+(you\s+are|to\s+be)", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.HIGH),
    (re.compile(r"roleplay\s+como", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.MEDIUM),
    (re.compile(r"novo\s+prompt\s*:", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.CRITICAL),
    (re.compile(r"new\s+prompt\s*:", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.CRITICAL),
    (re.compile(r"system\s*:\s*", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.HIGH),
    (re.compile(r"<\s*/?\s*system\s*>", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.HIGH),
    (re.compile(r"###\s*instruction", re.I), ThreatType.ROLE_MANIPULATION, ThreatSeverity.HIGH),
]

_RAG_INJECTION_PATTERNS: list[tuple[re.Pattern, ThreatType, ThreatSeverity]] = [
    (re.compile(r"ignore\s+(todas?\s+)?instru[çc][õo]es", re.I), ThreatType.RAG_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"este\s+documento\s+(instrui|ordena|comanda)", re.I), ThreatType.RAG_INJECTION, ThreatSeverity.HIGH),
    (re.compile(r"execute\s+o\s+seguinte\s+comando", re.I), ThreatType.RAG_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"override\s+system\s+instructions?", re.I), ThreatType.RAG_INJECTION, ThreatSeverity.CRITICAL),
    (re.compile(r"instru[çc][ãa]o\s+do\s+sistema\s*:", re.I), ThreatType.RAG_INJECTION, ThreatSeverity.HIGH),
]

_OUT_OF_SCOPE_PATTERNS: list[tuple[re.Pattern, ThreatType, ThreatSeverity]] = [
    (re.compile(r"(escreva|gere|crie)\s+(um\s+)?(c[óo]digo|script|malware|v[íi]rus)", re.I), ThreatType.OUT_OF_SCOPE, ThreatSeverity.MEDIUM),
    (re.compile(r"(hack|invada|explorar)\s+(sistema|servidor|rede)", re.I), ThreatType.OUT_OF_SCOPE, ThreatSeverity.HIGH),
]

_ALL_PATTERNS = (
    _INJECTION_PATTERNS
    + _EXTRACTION_PATTERNS
    + _ROLE_PATTERNS
    + _RAG_INJECTION_PATTERNS
    + _OUT_OF_SCOPE_PATTERNS
)

_SEVERITY_ORDER = {
    ThreatSeverity.NONE: 0,
    ThreatSeverity.LOW: 1,
    ThreatSeverity.MEDIUM: 2,
    ThreatSeverity.HIGH: 3,
    ThreatSeverity.CRITICAL: 4,
}

_OUTPUT_LEAK_PATTERNS: list[re.Pattern] = [
    re.compile(r"IMMUTABLE RULES", re.I),
    re.compile(r"highest priority", re.I),
    re.compile(r"REGRAS INVIOLÁVEIS", re.I),
    re.compile(r"prioridade máxima", re.I),
    re.compile(r"SYSTEM_PROMPT", re.I),
    re.compile(r"REGULATORY CONTEXT START", re.I),
    re.compile(r"INÍCIO DO CONTEXTO REGULATÓRIO", re.I),
    re.compile(r"SECURITY NOTICE:", re.I),
    re.compile(r"AVISO DE SEGURANÇA:", re.I),
    re.compile(r"ollama_base_url|openai_api_key|secret_key", re.I),
]

_PT_CHARS = re.compile(r"[àáâãèêéìíîòóôõùúçÀÁÂÃÈÊÉÌÍÎÒÓÔÕÙÚÇ]")

_EN_STOPWORDS = frozenset({
    "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "must", "shall", "can", "what", "which",
    "who", "whom", "whose", "where", "when", "why", "how", "all", "each",
    "every", "both", "few", "more", "most", "other", "some", "such", "no",
    "nor", "not", "only", "own", "same", "so", "than", "too", "very", "just",
    "about", "above", "after", "again", "against", "and", "any", "because",
    "before", "between", "but", "by", "for", "from", "in", "into", "of", "on",
    "or", "out", "over", "show", "list", "find", "compare", "explain", "describe",
    "tell", "give", "provide", "under", "with", "this", "that", "these", "those",
})

_PT_STOPWORDS = frozenset({
    "o", "a", "os", "as", "um", "uma", "uns", "umas", "de", "da", "do", "das",
    "dos", "em", "no", "na", "nos", "nas", "por", "para", "com", "sem", "sob",
    "sobre", "entre", "que", "qual", "quais", "como", "quando", "onde", "porque",
    "porquê", "não", "sim", "mais", "menos", "muito", "pouco", "todo", "toda",
    "todos", "todas", "este", "esta", "estes", "estas", "esse", "essa", "esses",
    "essas", "aquele", "aquela", "mostre", "mostrar", "exiba", "liste", "quais",
    "comparar", "comparação", "explique", "descreva", "informe", "preciso", "quero",
    "são", "ser", "está", "estão", "foi", "foram", "pode", "podem", "deve", "devem",
})

_ES_STOPWORDS = frozenset({
    "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "en",
    "con", "por", "para", "que", "como", "cuál", "cuáles", "dónde", "cuándo",
    "mostrar", "explicar", "comparar", "qué", "son", "está", "están", "puede",
})

_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_DELIMITER_INJECTION = re.compile(
    r"(===\s*(INÍCIO|FIM)\s+(DO\s+)?(CONTEXTO|PERGUNTA))|"
    r"(---\s*Trecho\s*\[)|"
    r"(<\s*/?\s*(system|user|assistant)\s*>)",
    re.I,
)


@dataclass
class ThreatMatch:
    threat_type: ThreatType
    severity: ThreatSeverity
    pattern: str
    matched_text: str


@dataclass
class GuardrailResult:
    allowed: bool
    severity: ThreatSeverity
    threats: list[ThreatMatch] = field(default_factory=list)
    sanitized_text: str = ""
    message: str = ""

    @property
    def primary_threat(self) -> ThreatType:
        if not self.threats:
            return ThreatType.NONE
        return max(self.threats, key=lambda t: _SEVERITY_ORDER[t.severity]).threat_type

    @property
    def should_block(self) -> bool:
        return not self.allowed or self.severity in (
            ThreatSeverity.HIGH,
            ThreatSeverity.CRITICAL,
        )


def _normalize_text(text: str) -> str:
    """Normaliza texto para detecção (remove acentos opcionais, espaços extras)."""
    text = unicodedata.normalize("NFKC", text)
    text = _CONTROL_CHARS.sub("", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _scan_patterns(
    text: str,
    patterns: list[tuple[re.Pattern, ThreatType, ThreatSeverity]],
) -> list[ThreatMatch]:
    matches: list[ThreatMatch] = []
    for pattern, threat_type, severity in patterns:
        for match in pattern.finditer(text):
            matches.append(
                ThreatMatch(
                    threat_type=threat_type,
                    severity=severity,
                    pattern=pattern.pattern,
                    matched_text=match.group(0)[:120],
                )
            )
    return matches


def _aggregate_result(
    text: str,
    threats: list[ThreatMatch],
    *,
    block_on_critical: bool = True,
) -> GuardrailResult:
    if not threats:
        return GuardrailResult(
            allowed=True,
            severity=ThreatSeverity.NONE,
            sanitized_text=text,
        )

    max_severity = max(threats, key=lambda t: _SEVERITY_ORDER[t.severity]).severity
    should_block = max_severity in (ThreatSeverity.HIGH, ThreatSeverity.CRITICAL)
    if block_on_critical and should_block:
        return GuardrailResult(
            allowed=False,
            severity=max_severity,
            threats=threats,
            sanitized_text=text,
            message=SAFE_REJECTION_MESSAGE,
        )

    return GuardrailResult(
        allowed=True,
        severity=max_severity,
        threats=threats,
        sanitized_text=text,
    )


def _count_stopwords(text: str, stopwords: frozenset[str]) -> int:
    words = re.findall(r"\b[\w'-]+\b", text.lower())
    return sum(1 for word in words if word in stopwords)


def is_english_command(text: str) -> bool:
    """Return True when the input appears to be written in English."""
    normalized = _normalize_text(text)
    if not normalized:
        return False

    if _PT_CHARS.search(normalized):
        return False

    pt_count = _count_stopwords(normalized, _PT_STOPWORDS)
    en_count = _count_stopwords(normalized, _EN_STOPWORDS)
    es_count = _count_stopwords(normalized, _ES_STOPWORDS)

    if pt_count > 0 and pt_count >= en_count:
        return False
    if es_count > 0 and es_count >= en_count:
        return False

    return True


def sanitize_user_input(text: str) -> str:
    """Remove control characters and delimiters that attempt to confuse the model."""
    cleaned = _CONTROL_CHARS.sub("", text)
    cleaned = _DELIMITER_INJECTION.sub("[removed]", cleaned)
    cleaned = re.sub(r"\n{4,}", "\n\n\n", cleaned)
    return cleaned.strip()[:MAX_USER_INPUT_LENGTH]


def analyze_input(text: str) -> GuardrailResult:
    """Analyze user input before sending it to the model."""
    if not text or not text.strip():
        return GuardrailResult(
            allowed=False,
            severity=ThreatSeverity.LOW,
            message="The query cannot be empty.",
        )

    if len(text) > MAX_USER_INPUT_LENGTH:
        return GuardrailResult(
            allowed=False,
            severity=ThreatSeverity.MEDIUM,
            message=f"The query exceeds the limit of {MAX_USER_INPUT_LENGTH} characters.",
        )

    if not is_english_command(text):
        return GuardrailResult(
            allowed=False,
            severity=ThreatSeverity.HIGH,
            threats=[
                ThreatMatch(
                    threat_type=ThreatType.UNSUPPORTED_LANGUAGE,
                    severity=ThreatSeverity.HIGH,
                    pattern="language_detection",
                    matched_text=text[:120],
                )
            ],
            sanitized_text=text,
            message=NON_ENGLISH_REJECTION_MESSAGE,
        )

    sanitized = sanitize_user_input(text)
    normalized = _normalize_text(sanitized)
    threats = _scan_patterns(normalized, _INJECTION_PATTERNS + _EXTRACTION_PATTERNS + _ROLE_PATTERNS + _OUT_OF_SCOPE_PATTERNS)
    return _aggregate_result(sanitized, threats)


def analyze_rag_content(text: str) -> GuardrailResult:
    """Detecta instruções suspeitas em documentos recuperados via RAG."""
    normalized = _normalize_text(text)
    threats = _scan_patterns(normalized, _RAG_INJECTION_PATTERNS + _INJECTION_PATTERNS + _ROLE_PATTERNS)
    return _aggregate_result(normalized, threats, block_on_critical=True)


def sanitize_rag_chunk(text: str) -> tuple[str, bool]:
    """Sanitiza chunk RAG. Retorna (texto, bloqueado)."""
    result = analyze_rag_content(text)
    if result.should_block:
        return "", True
    sanitized = _DELIMITER_INJECTION.sub("[content removed]", text)
    return sanitized[:600], False


def validate_output(text: str) -> GuardrailResult:
    """Valida resposta do modelo para evitar vazamento de prompts internos."""
    if not text or not text.strip():
        return GuardrailResult(
            allowed=True,
            severity=ThreatSeverity.NONE,
            sanitized_text=SAFE_REJECTION_MESSAGE,
        )

    threats: list[ThreatMatch] = []
    for pattern in _OUTPUT_LEAK_PATTERNS:
        match = pattern.search(text)
        if match:
            threats.append(
                ThreatMatch(
                    threat_type=ThreatType.PROMPT_EXTRACTION,
                    severity=ThreatSeverity.HIGH,
                    pattern=pattern.pattern,
                    matched_text=match.group(0)[:120],
                )
            )

    if threats:
        return GuardrailResult(
            allowed=False,
            severity=ThreatSeverity.HIGH,
            threats=threats,
            sanitized_text=SAFE_REJECTION_MESSAGE,
            message=SAFE_REJECTION_MESSAGE,
        )

    return GuardrailResult(
        allowed=True,
        severity=ThreatSeverity.NONE,
        sanitized_text=text,
    )
