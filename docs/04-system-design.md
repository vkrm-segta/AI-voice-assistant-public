# 04 - System Design

## High-Level vs. Low-Level System Design

### 1. Ingestion Pipeline Sequence

```mermaid
sequenceDiagram
    autonumber
    participant CLI as Ingestion Script CLI
    participant Adapter as Ingestion Adapter
    participant Source as External Source (Website / API)
    participant DB as PostgreSQL Repository
    participant Emb as Embedding Provider (OpenAI)

    CLI->>DB: Create new Knowledge Version (status: draft)
    CLI->>Adapter: Execute fetch(source)
    Adapter->>Source: Request pages / GET /api/projects
    Source-->>Adapter: Return HTML / JSON
    Adapter->>Adapter: Clean & Normalize Content
    Adapter->>Adapter: Generate SHA-256 Hash
    Adapter->>DB: Insert Raw & Normalized Documents
    CLI->>Adapter: Chunk Normalized Documents
    Adapter->>Emb: Batch Generate Embeddings (batch size = 50)
    Emb-->>Adapter: Return 1536d Float Arrays
    Adapter->>DB: Insert Chunks with Embeddings & Metadata
    CLI->>DB: Set Knowledge Version to 'active' (Archiving old active version)
    CLI-->>User: Output Ingestion Summary Report
```

### 2. Runtime Retrieval Sequence

```mermaid
sequenceDiagram
    autonumber
    participant User as User / Voice UI
    participant EL as ElevenLabs Agent
    participant API as Express API Tool Endpoint
    participant Emb as Embedding Provider
    participant DB as PostgreSQL pgvector
    participant Gap as Knowledge Gap Logger

    User->>EL: Speaks query: "What mobile apps has KeyMouse IT built?"
    EL->>API: POST /api/ai/tools/search-company-knowledge {"query": "..."}
    API->>API: Validate Request Schema (Zod)
    API->>Emb: Generate Embeddings for Query
    Emb-->>API: Query Vector (1536d)
    API->>DB: SELECT * FROM knowledge_chunks ORDER BY embedding <=> query_vector LIMIT 5
    DB-->>API: Top-K Relevant Chunks
    alt Similarity Score < Threshold (e.g. < 0.70)
        API->>Gap: Log Knowledge Gap Entry ("Does KeyMouse IT build rocket software?")
    end
    API-->>EL: JSON Response with Grounded Context & Sources
    EL-->>User: Speaks Answer using Grounded Context
```

## Key Engineering Decisions & Guarantees
1. **Source Isolation**: Ingestion adapters operate strictly out-of-band. Faults during ingestion do not affect live conversational sessions.
2. **Zero Ingest Drift**: Production retriever strictly filters `version_id = (SELECT id FROM knowledge_versions WHERE status = 'active')`.
3. **Fail-Fast Tool Boundary**: If the database or embedding provider fails during a tool invocation, the tool endpoint returns a controlled graceful error message instructing ElevenLabs to inform the user that company knowledge is temporarily unavailable.
