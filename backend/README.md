# RiskGovAI — Backend

FastAPI backend for **RiskGovAI**, a research platform developed during the **Global South AI Safety Hackathon** to support Artificial Intelligence governance and consultation of data protection legislation in Latin America.

---

## Project Overview

RiskGovAI combines a language model, Retrieval-Augmented Generation (RAG), and security guardrails to help researchers, practitioners, and policymakers explore Latin American data protection frameworks in a responsible way.

The backend exposes a REST API that:

- Indexes official regulatory documents into a vector database (ChromaDB)
- Retrieves relevant legal excerpts for user queries
- Generates grounded answers with the **Gemma 3 4B** model (via Ollama)
- Applies input/output guardrails to reduce misuse and hallucinations
- Returns structured citations for traceability

This repository focuses on the **backend service**. The companion frontend (React + Vite) lives in the project root under `src/`.

---

## Abstract

This work presents RiskGovAI, a platform developed during the Global South AI Safety Hackathon to support Artificial Intelligence governance and the consultation of data protection legislation in Latin America.

The solution aims to automate regulatory research, reduce interpretation errors, and facilitate access to normative information.

The architecture utilizes the Gemma 3 4B language model integrated with the Retrieval-Augmented Generation (RAG) technique, allowing for contextualized queries based on official documents.

For information storage and retrieval, ChromaDB was employed — a vector database responsible for indexing and retrieving relevant excerpts from the analyzed regulations.

The knowledge base brings together Brazil's General Data Protection Law (LGPD), Chile's Law 21.719, Colombia's Law 1581, and Mexico's Federal Law on the Protection of Personal Data Held by Private Parties (LFPDPPP).

Beyond handling queries, the platform allows for the comparison of requirements across different jurisdictions, identifying regulatory similarities and differences.

To increase response reliability and reduce hallucinations, supervision mechanisms known as Guardrails were implemented, ensuring greater alignment with the source materials used.

The results demonstrate that the combination of LLMs, RAG, ChromaDB, and Guardrails can expand access to regulatory knowledge and support responsible AI governance practices, contributing to safety and reliability goals.

---

## Objectives

- **Automate regulatory research** across multiple Latin American data protection frameworks
- **Reduce interpretation errors** by grounding answers in indexed source documents
- **Improve access to normative information** for non-specialist audiences
- **Support cross-jurisdiction analysis** by enabling filtered queries and structured comparisons
- **Promote responsible AI practices** through guardrails, citation-backed responses, and audit logging
- **Demonstrate a practical RAG architecture** suitable for governance and compliance research

---

## Solution Architecture

```
┌─────────────┐     HTTP/JSON      ┌──────────────────────────────────────┐
│   Client    │ ─────────────────► │           FastAPI Backend            │
│  (Frontend) │                    │                                      │
└─────────────┘                    │  ┌────────────┐    ┌──────────────┐  │
       ▲                           │  │ Guardrails │───►│ Secure Query │  │
       │                           │  │  (input)   │    │   Pipeline   │  │
       │                           │  └────────────┘    └──────┬───────┘  │
       │                           │                           │          │
       │                           │         ┌─────────────────▼───────┐  │
       │                           │         │   ChromaDB Retriever    │  │
       │                           │         │  (semantic search +     │  │
       │                           │         │   jurisdiction filter)  │  │
       │                           │         └─────────────┬───────────┘  │
       │                           │                       │              │
       │                           │         ┌─────────────▼───────────┐  │
       └───────────────────────────┤         │   LLM Service           │  │
         answer + citations        │         │  Ollama (Gemma 3 4B)    │  │
                                   │         │  OpenAI (optional)      │  │
                                   │         └─────────────┬───────────┘  │
                                   │                       │              │
                                   │         ┌─────────────▼───────────┐  │
                                   │         │ Guardrails (output)     │  │
                                   │         └─────────────────────────┘  │
                                   └──────────────────────────────────────┘
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    ▼                         ▼                         ▼
              documents/               chroma_db/                  SQLite
           (Markdown sources)      (vector index)              (app metadata)
```

**Request flow:**

1. User query is validated by input guardrails (injection, jailbreak, scope checks)
2. Relevant document chunks are retrieved from ChromaDB using sentence embeddings
3. Retrieved context is assembled into a secure prompt
4. The LLM generates an answer constrained to the provided regulatory context
5. Output guardrails validate the response before it is returned with citations

Document ingestion runs automatically on API startup and can be triggered manually via `ingest_documents.py`.

---

## Technologies Used

| Layer | Technology |
|-------|------------|
| API framework | [FastAPI](https://fastapi.tiangolo.com/) + [Uvicorn](https://www.uvicorn.org/) |
| Data validation | [Pydantic](https://docs.pydantic.dev/) |
| Relational storage | [SQLite](https://www.sqlite.org/) + [SQLAlchemy](https://www.sqlalchemy.org/) |
| Vector database | [ChromaDB](https://www.trychroma.com/) |
| Embeddings | [sentence-transformers](https://www.sbert.net/) (`all-MiniLM-L6-v2`) |
| Primary LLM | [Ollama](https://ollama.com/) — `gemma3:4b` |
| Fallback LLM | [OpenAI API](https://platform.openai.com/) — `gpt-4o-mini` (optional) |
| HTTP client | [httpx](https://www.python-httpx.org/) |

---

## AI Model and RAG Pipeline

### Language model

- **Primary:** Gemma 3 4B served locally through Ollama (`gemma3:4b`)
- **Fallback:** OpenAI GPT-4o-mini when Ollama is unavailable and an API key is configured
- **Generation settings:** low temperature (0.3) and bounded output length for factual consistency

### RAG pipeline

| Step | Description |
|------|-------------|
| **Ingestion** | Markdown files under `documents/` are chunked (~800 chars, 100 overlap), embedded, and stored in ChromaDB |
| **Sync tracking** | SHA-256 manifest detects file changes; only modified documents are re-indexed |
| **Retrieval** | Cosine similarity search returns top-k chunks above a relevance threshold (0.25) |
| **Filtering** | Optional jurisdiction filter narrows results to specific legal frameworks |
| **Prompting** | Retrieved excerpts are wrapped in a secure system prompt that restricts answers to provided context |
| **Response** | LLM output is validated and returned with structured citations (jurisdiction, article, excerpt, score) |

Pull the Ollama model before running queries locally:

```bash
ollama pull gemma3:4b
```

---

## Knowledge Base and Legal Documents

The regulatory knowledge base includes English-language Markdown sources organized by jurisdiction:

```
documents/
├── brazil/
│   └── LGPD_ENGLISH.md
├── chile/
│   └── Ley_21719_CHILE_ENGLISH.md
├── colombia/
│   ├── Ley_1581_de_2012_COLOMBIA_ENGLISH.md
│   └── Decreto_1377_de_2013_COLOMBIA_ENGLISH.md
└── mexico/
    └── LFPDPPP_2025_MEXICO.md
```

| Jurisdiction | Framework |
|--------------|-----------|
| Brazil | General Personal Data Protection Law (LGPD) |
| Chile | Law 21.719 |
| Colombia | Law 1581 of 2012 + Decree 1377 of 2013 |
| Mexico | LFPDPPP (Federal Law on the Protection of Personal Data Held by Private Parties) |

All `.md` files under `documents/` are indexed recursively during ingestion.

---

## Main Features

| Feature | Description |
|---------|-------------|
| **Regulatory query (RAG)** | Natural-language questions answered with citations from indexed legislation |
| **Jurisdiction filtering** | Restrict retrieval to one or more legal frameworks |
| **Automatic document sync** | Incremental re-indexing when source files change |
| **Structured citations** | Responses include jurisdiction, article reference, excerpt, and relevance score |
| **Health monitoring** | `/health` endpoint reports API status and RAG sync state |
| **Interactive API docs** | Auto-generated OpenAPI documentation at `/docs` |

---

## Regulatory Comparison

Cross-jurisdiction comparison is a core goal of RiskGovAI. The platform supports this in two complementary ways:

1. **Backend — filtered retrieval:** The `/api/normas/query` endpoint accepts an optional `jurisdicoes` (jurisdictions) list to retrieve and compare excerpts from specific frameworks within a single query.
2. **Frontend — structured comparison views:** The companion React application provides side-by-side comparison tables organized by regulatory themes (e.g., consent, data subject rights, cross-border transfers), highlighting similarities, gaps, and conflicts across jurisdictions.

Together, these capabilities help identify regulatory alignment and divergence across Latin American data protection regimes.

---

## Security and Reliability (Guardrails)

RiskGovAI implements a multi-layer security pipeline under `app/security/`:

### Input guardrails

- Prompt injection and jailbreak pattern detection (English and Portuguese)
- Role manipulation and system prompt extraction attempts
- Out-of-scope query detection
- Maximum input length enforcement (4,000 characters)
- Language validation (English-only queries)

### RAG guardrails

- Suspicious content analysis on retrieved document chunks
- Sanitization of chunks that contain injection-like patterns
- Audit logging of blocked RAG content

### Output guardrails

- Validation of LLM responses for leakage of system instructions
- Sanitized fallback messages when threats are detected
- Security notes included in API responses when applicable

### Audit trail

Security events (blocked requests, sanitized outputs, RAG threats) are logged to `logs/security_audit.log` for review and research purposes.

---

## Backend Installation and Local Setup

### Prerequisites

- **Python** 3.11+
- **Ollama** (recommended for local LLM inference) — [ollama.com](https://ollama.com)
- Suggested model: `gemma3:4b`

### Quick start

```bash
cd backend
cp .env.example .env
chmod +x run.sh
./run.sh
```

The `run.sh` script will:

1. Create a Python virtual environment (`venv/`) if it does not exist
2. Install dependencies from `requirements.txt`
3. Copy `.env.example` to `.env` if missing
4. Start the API with Uvicorn on port **8000**

Once running:

- API root: `http://localhost:8000`
- Interactive docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

### Manual document ingestion

Ingestion runs on startup, but you can manage the index manually:

```bash
source venv/bin/activate
python ingest_documents.py              # incremental sync
python ingest_documents.py --force      # full re-index
python ingest_documents.py --status     # check sync status
```

The ingestion script uses SHA-256 hashes to detect changes and re-index only modified files.

---

## Environment Configuration

Copy `.env.example` to `.env` and adjust as needed:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLite connection string | `sqlite:///./riskgov.db` |
| `OLLAMA_BASE_URL` | Ollama server URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Ollama model name | `gemma3:4b` |
| `OPENAI_API_KEY` | OpenAI API key (optional fallback) | *(empty)* |
| `OPENAI_MODEL` | OpenAI model name | `gpt-4o-mini` |
| `CHROMA_PERSIST_DIR` | ChromaDB storage path | `./chroma_db` |
| `EMBEDDING_MODEL` | Sentence-transformers model | `all-MiniLM-L6-v2` |
| `DOCUMENTS_DIR` | Regulatory documents directory | `./documents` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins (local dev) | `http://localhost:5173,...` |

**Important:** Never commit `.env` files with real API keys. The project `.gitignore` excludes `.env`, `venv/`, `chroma_db/`, `*.db`, and log files.

---

## Backend Folder Structure

```
backend/
├── app/
│   ├── config.py          # Application settings (Pydantic)
│   ├── main.py            # FastAPI entry point and lifespan hooks
│   ├── database/          # SQLAlchemy engine and session setup
│   ├── models/            # Database models
│   ├── routes/            # REST API endpoints
│   │   └── normas.py      # Regulatory query endpoint
│   ├── services/          # LLM integration (Ollama + OpenAI)
│   ├── security/          # Guardrails, secure pipeline, audit logging
│   │   ├── guardrails.py
│   │   ├── pipeline.py
│   │   ├── prompts.py
│   │   └── audit.py
│   └── rag/               # ChromaDB retriever and ingestion logic
│       └── retriever.py
├── documents/             # Regulatory knowledge base (.md)
├── chroma_db/             # Vector index (generated — do not commit)
├── logs/                  # Security audit logs (generated)
├── ingest_documents.py    # CLI for manual document indexing
├── run.sh                 # Local development startup script
├── requirements.txt       # Python dependencies
├── .env.example           # Environment variable template
└── README.md
```

---

## API Documentation

### Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/` | API metadata and status |
| `GET` | `/health` | Health check with RAG sync status |
| `POST` | `/api/normas/query` | Regulatory query with RAG + guardrails |

Full interactive documentation is available at `/docs` (Swagger UI) and `/redoc` when the server is running.

### `POST /api/normas/query`

Submit a natural-language regulatory question.

**Request body:**

```json
{
  "query": "What are the legal bases for processing personal data?",
  "jurisdicoes": ["lgpd", "ley1581"]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `query` | `string` | Yes | Question in English (1–4,000 characters) |
| `jurisdicoes` | `string[]` | No | Jurisdiction filter keys (Portuguese field name; see below) |

**Supported jurisdiction keys:**

| Key | Framework |
|-----|-----------|
| `lgpd` | Brazil — LGPD |
| `ley21719` | Chile — Law 21.719 |
| `ley1581` | Colombia — Law 1581 |
| `decreto1377` | Colombia — Decree 1377 |
| `lfpdppp` | Mexico — LFPDPPP |

**Response:**

```json
{
  "answer": "...",
  "citations": [
    {
      "id": "c1",
      "jurisdicao": "LGPD — Brazil",
      "artigo": "Article 7",
      "trecho": "...",
      "confianca": "alta",
      "score": 0.82,
      "origem": "LGPD (Law 13.709/2018)"
    }
  ],
  "reasoning": "...",
  "blocked": false,
  "security_note": null
}
```

**Citation fields** (JSON keys are in Portuguese for API compatibility):

| Field | English meaning | Notes |
|-------|-----------------|-------|
| `jurisdicao` | Jurisdiction | Display label for the legal framework |
| `artigo` | Article | Article or section reference |
| `trecho` | Excerpt | Relevant text snippet from the source document |
| `confianca` | Confidence | `alta` (high) or `parcial` (partial), based on retrieval score |
| `origem` | Source | Document or law identifier |
| `score` | Relevance score | Cosine similarity (0–1); higher is more relevant |

---

## Future Improvements

- Expand the knowledge base with additional jurisdictions and AI-specific regulations
- Add multilingual query support beyond English
- Implement user authentication and query history persistence
- Introduce automated evaluation benchmarks for citation accuracy
- Support batch comparison reports export (PDF/CSV)
- Add fine-grained access controls for multi-user environments
- Integrate additional embedding models for improved retrieval quality
- Provide unit and integration test coverage for guardrails and RAG pipeline

---

## License

This project was developed as part of the **Global South AI Safety Hackathon** for research and educational purposes in AI governance and regulatory compliance.

Please refer to the LICENSE file at the repository root for terms of use. If no license file is present, contact the project authors for permission before redistribution or commercial use.
