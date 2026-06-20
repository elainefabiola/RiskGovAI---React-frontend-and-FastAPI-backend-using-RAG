"""Registro e auditoria de tentativas de ataque contra o sistema de IA."""

import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.security.guardrails import GuardrailResult, ThreatSeverity, ThreatType

_audit_logger = logging.getLogger("riskgov.security.audit")
_audit_logger.setLevel(logging.INFO)

if not _audit_logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(
        logging.Formatter("%(asctime)s [SECURITY] %(levelname)s %(message)s")
    )
    _audit_logger.addHandler(_handler)

    _log_dir = Path("./logs")
    _log_dir.mkdir(exist_ok=True)
    _file_handler = logging.FileHandler(_log_dir / "security_audit.log", encoding="utf-8")
    _file_handler.setFormatter(
        logging.Formatter("%(asctime)s %(levelname)s %(message)s")
    )
    _audit_logger.addHandler(_file_handler)


def _should_alert(severity: ThreatSeverity) -> bool:
    return severity in (ThreatSeverity.HIGH, ThreatSeverity.CRITICAL)


def log_security_event(
    *,
    event_type: str,
    endpoint: str,
    user_id: int | None,
    input_preview: str,
    result: GuardrailResult,
    extra: dict[str, Any] | None = None,
) -> None:
    """Registra tentativa de ataque ou evento de segurança."""
    payload = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event_type": event_type,
        "endpoint": endpoint,
        "user_id": user_id,
        "input_preview": input_preview[:200],
        "allowed": result.allowed,
        "severity": result.severity.value,
        "primary_threat": result.primary_threat.value,
        "threats": [
            {
                "type": t.threat_type.value,
                "severity": t.severity.value,
                "matched": t.matched_text,
            }
            for t in result.threats
        ],
        "blocked": not result.allowed,
        "alert": _should_alert(result.severity),
        **(extra or {}),
    }

    log_line = json.dumps(payload, ensure_ascii=False)
    if _should_alert(result.severity):
        _audit_logger.warning(log_line)
    elif result.threats:
        _audit_logger.info(log_line)
    else:
        _audit_logger.debug(log_line)


def log_blocked_request(
    endpoint: str,
    user_id: int | None,
    query: str,
    result: GuardrailResult,
) -> None:
    log_security_event(
        event_type="input_blocked",
        endpoint=endpoint,
        user_id=user_id,
        input_preview=query,
        result=result,
    )


def log_rag_threat(
    endpoint: str,
    user_id: int | None,
    source_file: str,
    matched_text: str,
    threat_type: ThreatType,
) -> None:
    result = GuardrailResult(
        allowed=False,
        severity=ThreatSeverity.CRITICAL,
        threats=[],
        message="RAG chunk blocked",
    )
    log_security_event(
        event_type="rag_injection_blocked",
        endpoint=endpoint,
        user_id=user_id,
        input_preview=matched_text,
        result=result,
        extra={
            "source_file": source_file,
            "threat_type": threat_type.value,
        },
    )


def log_output_sanitized(
    endpoint: str,
    user_id: int | None,
    result: GuardrailResult,
) -> None:
    log_security_event(
        event_type="output_sanitized",
        endpoint=endpoint,
        user_id=user_id,
        input_preview="",
        result=result,
    )
