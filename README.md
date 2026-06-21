# RiskGovAI

A platform for AI research and governance for querying and comparing data protection legislation in Latin America, developed during the **Global South AI Safety Hackathon**.

The project combines a React frontend with a FastAPI backend using RAG (Retrieval-Augmented Generation), the **Gemma 3 4B** model via Ollama, and safety guardrails to deliver responses grounded in official regulatory documents.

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

## Features

| Module | Description |
|--------|-------------|
| **Regulatory search (RAG)** | Natural-language queries with responses citing excerpts from indexed laws |
| **Jurisdiction comparison** | Comparative tables across regulatory frameworks (Brazil, Chile, Colombia, Mexico) |
| **Guardrails** | Prompt injection detection, scope validation, and security auditing |
| **Structured citations** | Jurisdiction, article, excerpt, and relevance score included in every response |

---

## Architecture

```
┌─────────────────────┐         HTTP/JSON         ┌──────────────────────────────┐
│  Frontend (React)   │ ────────────────────────► │  Backend (FastAPI)           │
│  Vite + TypeScript  │                           │                              │
└─────────────────────┘                           │  Guardrails → RAG → LLM      │
         │                                        └──────────────┬───────────────┘
         │  Query norms / Comparisons                            │
         ▼                                                       ▼
  src/app/components/                              ChromaDB + documents/
  src/services/api.ts                              Ollama (gemma3:4b)
```

**Query workflow:**

1. The frontend sends the question to `POST /api/normas/query`
2. Input guardrails validate the query (injection, scope, language)
3. ChromaDB retrieves relevant excerpts from regulatory documents
4. The LLM generates a response based exclusively on the retrieved context
5. Output guardrails validate the response before returning it with citations

Detailed API, RAG, and guardrails documentation: [`backend/README.md`](backend/README.md).

---

## Prerequisites

- **Node.js** 18+ (frontend)
- **Python** 3.11+ (backend)
- **Ollama** — [ollama.com](https://ollama.com) (local LLM inference)

Recommended model:

```bash
ollama pull gemma3:4b
```

---

## Installation and local setup

### 1. Backend (API)

```bash
cd backend
cp .env.example .env
chmod +x run.sh
./run.sh
```

The `run.sh` script creates the virtual environment, installs dependencies, and starts the API at `http://localhost:8000`.

Useful endpoints:

- Interactive documentation: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

Manual document ingestion (optional — also runs on startup):

```bash
source venv/bin/activate
python ingest_documents.py              # incremental sync
python ingest_documents.py --force      # full reindexing
python ingest_documents.py --status     # index status
```

### 2. Frontend (interface)

In another terminal, from the project root:

```bash
cp .env.example .env
npm install
npm run dev
```

The interface will be available at `http://localhost:5173`.

The `VITE_API_BASE_URL` variable in `.env` points to the local API (`http://localhost:8000/api`).

---

## Knowledge base

Regulatory documents in Markdown, organized by jurisdiction:

| Jurisdiction | Framework |
|--------------|-----------|
| Brazil | LGPD |
| Chile | Law 21.719 |
| Colombia | Law 1581/2012 + Decree 1377/2013 |
| Mexico | LFPDPPP |

Files located in `backend/documents/`. The vector index is generated locally in `backend/chroma_db/` (not versioned).

---

## Repository structure

```
RiskGovAIApp_V2/
├── src/                    # React + Vite frontend
│   ├── app/                # Components, data, and configuration
│   └── services/           # API HTTP client
├── backend/                # FastAPI backend
│   ├── app/                # Routes, RAG, LLM, guardrails
│   ├── documents/          # Regulatory sources (.md)
│   ├── ingest_documents.py # Indexing CLI
│   ├── run.sh              # Local development script
│   └── README.md           # API documentation
├── .env.example            # Frontend environment variables (template)
├── package.json
└── vite.config.ts
```

---

## Environment configuration

### Frontend (`.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | API base URL | `http://localhost:8000/api` |

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`. Key variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `OLLAMA_BASE_URL` | Ollama URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Local model | `gemma3:4b` |
| `OPENAI_API_KEY` | OpenAI fallback (optional) | *(empty)* |
| `CORS_ORIGINS` | Allowed frontend origins | Localhost URLs |

**Never commit `.env` files with real keys.** The `.gitignore` excludes `.env`, `venv/`, `chroma_db/`, SQLite databases, and logs.

---

## Security

- `.env` files and credentials are listed in `.gitignore`
- Use only `.env.example` as reference — no real data
- The guardrails pipeline logs events to `backend/logs/security_audit.log` (generated locally, not versioned)
- API keys (OpenAI) are optional and read exclusively via environment variables

---

## Technologies

| Layer | Stack |
|-------|-------|
| Frontend | React 18, Vite 6, TypeScript, Lucide Icons |
| Backend | FastAPI, Uvicorn, SQLAlchemy, Pydantic |
| RAG | ChromaDB, sentence-transformers (`all-MiniLM-L6-v2`) |
| LLM | Ollama (Gemma 3 4B) + OpenAI GPT-4o-mini (optional fallback) |

---

## License

Project developed for research and educational purposes in AI governance and regulatory compliance, in the context of the **Global South AI Safety Hackathon**.

See the LICENSE file in the repository root. If no license is defined, contact the authors before redistribution or commercial use.# RiskGovAI---React-frontend-and-FastAPI-backend-using-RAG
