import hashlib
import json
import os
import re
from pathlib import Path

import chromadb
from chromadb.config import Settings as ChromaSettings
from sentence_transformers import SentenceTransformer

from app.config import get_settings
from app.security.audit import log_rag_threat
from app.security.guardrails import analyze_rag_content, sanitize_rag_chunk
from app.security.prompts import RAG_CHUNK_TEMPLATE

settings = get_settings()

MIN_RELEVANCE_SCORE = 0.25

JURISDICTION_MAP = {
    "lgpd": ["brazil"],
    "ley21719": ["chile"],
    "ley1581": ["colombia"],
    "decreto1377": ["colombia"],
    "lfpdppp": ["mexico"],
    "euaiact": ["standards"],
}

JURISDICTION_LABELS = {
    "brazil": "LGPD — Brasil",
    "chile": "Ley 21.719 — Chile",
    "colombia": "Ley 1581 / Decreto 1377 — Colômbia",
    "mexico": "LFPDPPP — México",
    "standards": "EU AI Act",
}

DOCUMENT_LABELS = {
    "LGPD_ENGLISH": "LGPD (Lei 13.709/2018)",
    "Ley_21719_CHILE_ENGLISH": "Ley 21.719 — Chile",
    "Ley_1581_de_2012_COLOMBIA_ENGLISH": "Ley 1581 de 2012 — Colômbia",
    "Decreto_1377_de_2013_COLOMBIA_ENGLISH": "Decreto 1377 de 2013 — Colômbia",
    "LFPDPPP_2025_MEXICO": "LFPDPPP 2025 — México",
    "eu_ai_act": "EU AI Act",
}

_embedding_model: SentenceTransformer | None = None
_chroma_client: chromadb.ClientAPI | None = None


def get_embedding_model() -> SentenceTransformer:
    global _embedding_model
    if _embedding_model is None:
        _embedding_model = SentenceTransformer(settings.embedding_model)
    return _embedding_model


def get_chroma_client() -> chromadb.ClientAPI:
    global _chroma_client
    if _chroma_client is None:
        os.makedirs(settings.chroma_persist_dir, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(
            path=settings.chroma_persist_dir,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
    return _chroma_client


def get_collection():
    client = get_chroma_client()
    return client.get_or_create_collection(
        name="riskgov_regulations",
        metadata={"hnsw:space": "cosine"},
    )


def chunk_text(text: str, chunk_size: int = 800, overlap: int = 100) -> list[str]:
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    chunks: list[str] = []
    current = ""

    for para in paragraphs:
        if len(current) + len(para) < chunk_size:
            current = f"{current}\n\n{para}".strip()
        else:
            if current:
                chunks.append(current)
            if len(para) > chunk_size:
                words = para.split()
                current = ""
                for word in words:
                    if len(current) + len(word) < chunk_size:
                        current = f"{current} {word}".strip()
                    else:
                        if current:
                            chunks.append(current)
                        current = word
            else:
                current = para

    if current:
        chunks.append(current)

    return chunks


def extract_article(text: str) -> str:
    patterns = [
        r"Art(?:igo|\.)?\s*\.?\s*(\d+)",
        r"Artículo\s+(\d+)",
        r"Article\s+(\d+)",
        r"\*\*Article\s+(\d+)",
        r"\(Art\.\s*(\d+)\)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return f"Art. {match.group(1)}"
    return "Trecho"


def _manifest_path() -> Path:
    return Path(settings.chroma_persist_dir) / "documents_manifest.json"


def _iter_document_files(docs_path: Path) -> list[Path]:
    files: list[Path] = []
    for md_file in sorted(docs_path.rglob("*.md")):
        jurisdiction = md_file.parent.name
        if jurisdiction == "documents":
            continue
        files.append(md_file)
    return files


def compute_documents_manifest(documents_dir: str | Path | None = None) -> dict:
    docs_path = Path(documents_dir or settings.documents_dir)
    manifest: dict[str, dict] = {}
    for md_file in _iter_document_files(docs_path):
        rel_path = md_file.relative_to(docs_path).as_posix()
        content = md_file.read_bytes()
        manifest[rel_path] = {
            "size": len(content),
            "sha256": hashlib.sha256(content).hexdigest(),
        }
    return manifest


def documents_need_reindex(
    documents_dir: str | Path | None = None,
    *,
    force: bool = False,
) -> bool:
    if force:
        return True

    docs_path = Path(documents_dir or settings.documents_dir)
    if not docs_path.exists():
        return False

    manifest_file = _manifest_path()
    if not manifest_file.exists():
        return True

    try:
        stored = json.loads(manifest_file.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return True

    return compute_documents_manifest(docs_path) != stored.get("files", {})


def _save_documents_manifest(manifest: dict) -> None:
    manifest_file = _manifest_path()
    manifest_file.parent.mkdir(parents=True, exist_ok=True)
    manifest_file.write_text(json.dumps(manifest, indent=2), encoding="utf-8")


def _clear_collection(collection) -> int:
    existing_ids = collection.get()["ids"]
    if existing_ids:
        collection.delete(ids=existing_ids)
    return len(existing_ids)


def _document_label(md_file: Path) -> str:
    return DOCUMENT_LABELS.get(md_file.stem, md_file.stem.replace("_", " "))


def ingest_documents(
    documents_dir: str | None = None,
    *,
    force: bool = False,
) -> int:
    docs_path = Path(documents_dir or settings.documents_dir)
    if not docs_path.exists():
        print(f"Diretório de documentos não encontrado: {docs_path}")
        return 0

    collection = get_collection()
    existing = collection.count()

    if existing > 0 and not documents_need_reindex(documents_dir, force=force):
        print(f"Coleção já sincronizada com {existing} chunks. Pulando ingestão.")
        return existing

    if existing > 0:
        removed = _clear_collection(collection)
        print(f"Documentos alterados — removidos {removed} chunks antigos.")

    model = get_embedding_model()
    all_ids: list[str] = []
    all_docs: list[str] = []
    all_metas: list[dict] = []

    indexed_files: list[str] = []
    for md_file in _iter_document_files(docs_path):
        jurisdiction = md_file.parent.name
        rel_path = md_file.relative_to(docs_path).as_posix()
        indexed_files.append(rel_path)

        text = md_file.read_text(encoding="utf-8", errors="ignore")
        chunks = chunk_text(text)
        doc_label = _document_label(md_file)

        for i, chunk in enumerate(chunks):
            chunk_id = f"{jurisdiction}_{md_file.stem}_{i}"
            all_ids.append(chunk_id)
            all_docs.append(chunk)
            all_metas.append({
                "jurisdiction": jurisdiction,
                "jurisdiction_label": JURISDICTION_LABELS.get(jurisdiction, jurisdiction),
                "source_file": md_file.name,
                "document_label": doc_label,
                "article": extract_article(chunk),
                "chunk_index": i,
            })

    if not all_docs:
        print("Nenhum documento encontrado para ingestão.")
        return 0

    print(
        f"Indexando {len(indexed_files)} documento(s): "
        + ", ".join(indexed_files)
    )
    print(f"Gerando embeddings para {len(all_docs)} chunks...")
    embeddings = model.encode(all_docs, show_progress_bar=True).tolist()

    batch_size = 100
    for i in range(0, len(all_ids), batch_size):
        collection.add(
            ids=all_ids[i : i + batch_size],
            documents=all_docs[i : i + batch_size],
            embeddings=embeddings[i : i + batch_size],
            metadatas=all_metas[i : i + batch_size],
        )

    manifest = {
        "files": compute_documents_manifest(docs_path),
        "chunk_count": len(all_docs),
        "indexed_files": indexed_files,
    }
    _save_documents_manifest(manifest)

    print(f"Ingestão concluída: {len(all_docs)} chunks indexados.")
    return len(all_docs)


def get_documents_status(documents_dir: str | None = None) -> dict:
    docs_path = Path(documents_dir or settings.documents_dir)
    collection = get_collection()
    manifest_file = _manifest_path()
    stored_manifest = None
    if manifest_file.exists():
        try:
            stored_manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            stored_manifest = None

    current_files = compute_documents_manifest(docs_path) if docs_path.exists() else {}
    return {
        "documents_dir": str(docs_path),
        "files_on_disk": list(current_files.keys()),
        "file_count": len(current_files),
        "chunk_count": collection.count(),
        "synced": not documents_need_reindex(documents_dir),
        "last_indexed_files": (stored_manifest or {}).get("indexed_files", []),
    }


def search_context(
    query: str,
    jurisdictions: list[str] | None = None,
    n_results: int = 5,
    *,
    endpoint: str = "rag",
    user_id: int | None = None,
) -> tuple[list[dict], int]:
    collection = get_collection()
    if collection.count() == 0:
        return [], 0

    model = get_embedding_model()
    query_embedding = model.encode([query]).tolist()

    where_filter = None
    if jurisdictions:
        folder_names = set()
        for j in jurisdictions:
            folder_names.update(JURISDICTION_MAP.get(j.lower(), [j.lower()]))
        if folder_names:
            where_filter = {"jurisdiction": {"$in": list(folder_names)}}

    results = collection.query(
        query_embeddings=query_embedding,
        n_results=n_results * 2,
        where=where_filter,
        include=["documents", "metadatas", "distances"],
    )

    citations: list[dict] = []
    blocked_count = 0

    if results["documents"] and results["documents"][0]:
        for doc, meta, dist in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        ):
            score = round(1 - dist, 3)
            if score < MIN_RELEVANCE_SCORE:
                continue

            rag_check = analyze_rag_content(doc)
            source_file = meta.get("source_file", "desconhecido")

            if rag_check.should_block:
                blocked_count += 1
                if rag_check.threats:
                    threat = rag_check.threats[0]
                    log_rag_threat(
                        endpoint=endpoint,
                        user_id=user_id,
                        source_file=source_file,
                        matched_text=threat.matched_text,
                        threat_type=threat.threat_type,
                    )
                continue

            sanitized_trecho, was_blocked = sanitize_rag_chunk(doc)
            if was_blocked:
                blocked_count += 1
                continue

            doc_label = meta.get("document_label") or source_file
            citations.append({
                "jurisdiction": meta.get("jurisdiction_label", meta.get("jurisdiction", "")),
                "article": meta.get("article", ""),
                "source_file": source_file,
                "trecho": sanitized_trecho,
                "confianca": "alta" if dist < 0.5 else "parcial",
                "score": score,
                "origin": f"{meta.get('jurisdiction_label', '')} / {doc_label}",
            })

            if len(citations) >= n_results:
                break

    return citations, blocked_count


def build_secure_context_string(citations: list[dict]) -> str:
    if not citations:
        return "Nenhum documento relevante encontrado na base de conhecimento."
    parts = []
    for i, c in enumerate(citations, 1):
        parts.append(
            RAG_CHUNK_TEMPLATE.format(
                index=i,
                origin=c.get("origin", c["jurisdiction"]),
                confidence=f"{c['confianca']} (score: {c['score']})",
                content=c["trecho"],
            )
        )
    return "\n\n".join(parts)
