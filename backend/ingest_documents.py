#!/usr/bin/env python3
"""Script de ingestão de documentos regulatórios no ChromaDB."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from app.rag.retriever import get_documents_status, ingest_documents


def main():
    import argparse

    parser = argparse.ArgumentParser(description="Ingerir documentos no ChromaDB")
    parser.add_argument(
        "--force",
        action="store_true",
        help="Limpar coleção existente e reingerir",
    )
    parser.add_argument(
        "--status",
        action="store_true",
        help="Exibir status de sincronização sem ingerir",
    )
    parser.add_argument(
        "--docs-dir",
        default="./documents",
        help="Diretório com documentos .md",
    )
    args = parser.parse_args()

    if args.status:
        status = get_documents_status(args.docs_dir)
        print(f"Diretório: {status['documents_dir']}")
        print(f"Arquivos: {status['file_count']}")
        print(f"Chunks indexados: {status['chunk_count']}")
        print(f"Sincronizado: {status['synced']}")
        for path in status["files_on_disk"]:
            print(f"  - {path}")
        return

    count = ingest_documents(args.docs_dir, force=args.force)
    status = get_documents_status(args.docs_dir)
    print(f"Total de chunks na coleção: {count}")
    print(f"Sincronizado: {status['synced']}")


if __name__ == "__main__":
    main()
