# 03 - System Architecture

## Architecture Overview

The system is structured as a pnpm monorepo consisting of a Next.js client (`apps/web`), an Express backend service (`apps/api`), shared packages (`packages/types`, `packages/validation`, `packages/config`), and automated ingestion CLI scripts.

```mermaid
graph TD
    subgraph Data Sources
        WS["KeyMouse IT Website\n(keymouseit.com)"]
        PA["Project Data API\n(110.225.254.164:3007/api)"]
    end

    subgraph One-Time Ingestion Pipeline
        WA["WebsiteIngestionAdapter"]
        PAA["ProjectDataIngestionAdapter"]
        NORM["Normalizer & Cleaner"]
        CHUNK["Semantic Chunker"]
        EMB["Embedding Generator"]
        WS --> WA
        PA --> PAA
        WA --> NORM
        PAA --> NORM
        NORM --> CHUNK
        CHUNK --> EMB
    end

    subgraph Core Infrastructure
        DB[("PostgreSQL 16\n+ pgvector")]
        EMB --> DB
    end

    subgraph Runtime Request Flow
        USER(("User / Visitor"))
        WEB["Next.js App\n(apps/web)"]
        EL["ElevenLabs\nConversational Agent"]
        API["Express Backend API\n(apps/api)"]
        RET["RAG Retriever Service"]

        USER <-->|"WebRTC / Voice"| WEB
        WEB <-->|"Audio / Session"| EL
        EL -->|"POST /api/ai/tools/search-company-knowledge"| API
        API --> RET
        RET -->|"Cosine Vector Search"| DB
        DB -->|"Relevant Chunks"| RET
        RET -->|"Grounded Context"| API
        API -->|"JSON Context Response"| EL
    end
```

## Core Component Responsibilities

### 1. Ingestion Subsystem (`apps/api/src/modules/ingestion`)
- Executes out-of-band via CLI (`pnpm ingest:all`).
- Pulls raw documents from the website and project API.
- Cleans HTML, strips UI noise, normalizes text into clean Markdown.
- Splits documents into semantic chunks (300-500 tokens with 50-token overlap).
- Generates 1536d vector embeddings via OpenAI `text-embedding-3-small`.
- Persists data to PostgreSQL versioned tables (`knowledge_versions`, `knowledge_documents`, `knowledge_chunks`).

### 2. Knowledge Database (`PostgreSQL 16 + pgvector`)
- Houses relational knowledge metadata and vector embeddings.
- Vector index: HNSW (Hierarchical Navigable Small World) with `vector_cosine_ops` for fast similarity search.

### 3. Backend API (`apps/api`)
- Node.js + Express with TypeScript.
- Exposes tool endpoint: `POST /api/ai/tools/search-company-knowledge`.
- Handles vector search query embeddings, similarity filtering, threshold cutoffs, and knowledge gap logging.

### 4. ElevenLabs Conversational AI Agent
- Handles STT (Speech-to-Text) and TTS (Text-to-Speech) on client edge.
- Executes system prompt grounding rules.
- Triggers server-side tool calls when company facts are queried.

### 5. Frontend Client (`apps/web`)
- Next.js 14 App Router application.
- Integrates `@elevenlabs/react` or WebSockets for natural voice sessions.
- Displays live call connection states, real-time speech visualization, transcript log, and controls.
