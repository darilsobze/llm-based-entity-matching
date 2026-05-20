# Entity Matcher — LLM-based Company Deduplication

Intelligent intake form that detects duplicate companies in real time as you type, using three matching strategies you can compare side by side.

---

## Features

- **Live deduplication** — matching triggers automatically as you type the company name
- **Three providers** to compare:
  - **GPT-4o-mini** — cloud, fast (~2 s), requires OpenAI key
  - **Ollama (Local)** — any model running locally via Ollama
  - **Hybrid EM** — fuzzy match + embedding similarity + optional LLM fallback, milliseconds for clear matches
- **4 embedding models** selectable in Hybrid mode: `nomic-embed-text`, `mxbai-embed-large`, `all-minilm`, `bge-m3`
- **Match score breakdown** — each result shows per-stage scores (Fuzzy %, Embedding %, LLM %)
- **Company database** — view, add, and append notes to existing records

---

## Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | React + Vite + TypeScript         |
| Backend  | Node.js + Express + TypeScript    |
| Database | PostgreSQL 16                     |
| LLMs     | OpenAI API, Ollama (local)        |

---

## Quick Start — Docker (recommended)

The easiest way to run the project. Handles PostgreSQL, Ollama, and GPU automatically.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes `docker compose`)
- **NVIDIA GPU (optional but recommended for Ollama speed)**
  - Windows/Mac: enable GPU in Docker Desktop → Settings → Resources → GPU
  - Linux: install [`nvidia-container-toolkit`](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html)

### Steps

```bash
# 1. Clone the repo
git clone <repo-url>
cd llm-em2

# 2. Create your .env file
cp .env.example .env
# Open .env and set OPENAI_API_KEY=sk-...

# 3. Start all services
make up
# or: docker compose up --build -d

# 4. Pull Ollama models (one-time, ~5–10 min depending on connection)
make pull-models

# 5. Open the app
# http://localhost:5173
```

### Useful commands

```bash
make up            # Build and start all services in background
make down          # Stop all services
make pull-models   # Download all Ollama models into the container
make logs          # Stream logs from all services
make clean         # Stop services and delete all data volumes
```

If `make` is not available (Windows without Git Bash), use the raw commands:

```bash
docker compose up --build -d
docker compose exec ollama ollama pull nomic-embed-text
docker compose logs -f
```

---

## Local Development

Run each service manually for faster iteration.

### Prerequisites

- Node.js 20+
- PostgreSQL running on port 5433
- [Ollama](https://ollama.com) installed locally

### Setup

```bash
# 1. Create .env at the repo root
cp .env.example .env
# Fill in OPENAI_API_KEY and verify DATABASE_URL matches your local Postgres

# 2. Install and start the backend
cd backend
npm install
npm run dev        # runs on http://localhost:4000

# 3. In a new terminal, install and start the frontend
cd frontend
npm install
npm run dev        # runs on http://localhost:5173
```

### Pull Ollama models for Hybrid EM

```bash
ollama pull nomic-embed-text    # 274 MB — fast, general purpose
ollama pull all-minilm          #  46 MB — fastest, smallest
ollama pull mxbai-embed-large   # 670 MB — high quality
ollama pull bge-m3              # 1.2 GB — multilingual (best for DE/EN names)
ollama pull gemma4:e2b          # for the Ollama provider
```

---

## Environment Variables

| Variable          | Description                              | Default                                              |
|-------------------|------------------------------------------|------------------------------------------------------|
| `OPENAI_API_KEY`  | OpenAI API key (required for GPT provider) | —                                                  |
| `DATABASE_URL`    | PostgreSQL connection string             | `postgresql://postgres:postgres@localhost:5433/entity_matching` |
| `OLLAMA_BASE_URL` | Ollama API base URL                      | `http://127.0.0.1:11434`                             |
| `OLLAMA_MODEL`    | Default generative model for Ollama      | `gemma4:e2b`                                         |

> In Docker mode, `DATABASE_URL` and `OLLAMA_BASE_URL` are overridden automatically by `docker-compose.yml`.

---

## How Hybrid EM Works

Three stages run in order, with the LLM only firing when the first two are inconclusive:

```
Input: "Mycrossoft"
│
├─ Stage 1: Fuzzy match (Levenshtein)        ~1 ms
│  Catches typos and near-exact name matches
│
├─ Stage 2: Embedding similarity (Ollama)    ~10–50 ms
│  Cosine similarity between text embeddings
│  Combined score = 35% fuzzy + 65% embedding
│
└─ Stage 3: LLM reranker                     only if score 42–82%
   Ollama generative model resolves ambiguous cases
   (e.g. "Meyer" vs "Meier" in the same DB)
```

Each match card shows the full breakdown: `Fuzzy 72% · Emb 88% · LLM skipped`

---

## Project Structure

```
llm-em2/
├── .env.example
├── docker-compose.yml
├── Makefile
├── backend/
│   ├── Dockerfile
│   ├── src/
│   │   ├── index.ts          — Express app entry point
│   │   ├── db.ts             — PostgreSQL pool + queries
│   │   ├── routes/
│   │   │   ├── companies.ts  — CRUD endpoints
│   │   │   └── match.ts      — matching endpoints
│   │   └── llm/
│   │       ├── index.ts      — provider router
│   │       ├── openai.ts     — GPT-4o-mini provider
│   │       ├── ollama.ts     — Ollama generative provider
│   │       ├── hybrid.ts     — Hybrid EM pipeline
│   │       └── embeddings.ts — Ollama embeddings client
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── App.tsx
        ├── api.ts
        └── components/
            ├── LLMSelector.tsx    — provider + model picker
            ├── IntakeForm.tsx     — main intake form with live matching
            ├── MatchProposals.tsx — match result cards
            └── CompanyTable.tsx   — database view
```

---

## API Reference

| Method | Endpoint                    | Description                        |
|--------|-----------------------------|------------------------------------|
| POST   | `/api/match`                | Run entity matching                |
| GET    | `/api/match/ollama-models`  | List installed Ollama models       |
| GET    | `/api/match/hybrid-models`  | List supported embedding models with install status |
| GET    | `/api/companies`            | List all companies                 |
| POST   | `/api/companies`            | Create a company                   |
| PATCH  | `/api/companies/:id`        | Append notes to a company          |

**POST `/api/match` body:**
```json
{
  "name": "Mycrossoft",
  "address": "Redmond, WA",
  "provider": "openai" | "ollama" | "hybrid",
  "embeddingModel": "nomic-embed-text"
}
```
