from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database.db import init_db
from app.routes import normas

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    try:
        from app.rag.retriever import ingest_documents
        ingest_documents()
    except Exception as e:
        print(f"Aviso: ingestão RAG não executada na inicialização: {e}")
    yield


app = FastAPI(
    title="RiskGovAI API",
    description="Backend MVP para governança de riscos de IA — Hackathon",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(normas.router, prefix="/api")


@app.get("/")
def root():
    return {
        "app": "RiskGovAI API",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "online",
    }


@app.get("/health")
def health():
    rag_status = {"synced": False, "chunk_count": 0, "file_count": 0}
    try:
        from app.rag.retriever import get_documents_status
        rag_status = get_documents_status()
    except Exception:
        pass
    return {"status": "ok", "rag": rag_status}
