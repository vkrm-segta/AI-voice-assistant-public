# 02 - Requirements Specification

## 1. Functional Requirements

### 1.1 Knowledge Ingestion
- **Website Ingestion Adapter (`WebsiteIngestionAdapter`)**:
  - Discover URLs via sitemap (`https://keymouseit.com/sitemap.xml`) and page crawling restricted strictly to `keymouseit.com`.
  - Extract structured semantic text from HTML/React SPA DOM while removing navbars, footers, scripts, tracking pixels, and boilerplate.
  - Compute SHA-256 content hashes (`normalizedContent`) to prevent duplicate document creation.
- **Project Data Ingestion Adapter (`ProjectDataIngestionAdapter`)**:
  - Fetch JSON directly from internal endpoint `http://110.225.254.164:3007/api/projects`.
  - Validate payload structure using Zod (`ProjectApiSchema`).
  - Extract project fields (`name`, `description`, `category`, `tech_stacks`, `url`, `country`, `niche`, `testimonial`).
  - Standardize tech stack arrays and niche categories.
- **Controlled One-Time Execution**:
  - CLI commands (`pnpm ingest:website`, `pnpm ingest:projects`, `pnpm ingest:all`).
  - No background polling or continuous site crawling in V1.
- **Knowledge Versioning**:
  - Manage knowledge versions (`draft` -> `processing` -> `ready` -> `active` -> `archived`).
  - Maintain historical versions for instant rollback capabilities.

### 1.2 Retrieval-Augmented Generation (RAG)
- **Vector Embeddings**: Generate 1536-dimensional embeddings for chunks using OpenAI `text-embedding-3-small` (or configured provider).
- **Semantic Vector Search**: Perform cosine distance similarity search (`<=>` operator in `pgvector`) over `knowledge_chunks` filtered by `version_id = active_version_id`.
- **Source Attribution**: Retain `source_url`, `document_title`, `document_type`, and `section` metadata on every chunk.

### 1.3 ElevenLabs Voice AI Integration
- **Server-Side Tool (`search_company_knowledge`)**: Expose an authenticated HTTP endpoint `POST /api/ai/tools/search-company-knowledge` callable by the ElevenLabs Agent.
- **Voice UI**: Next.js client interface with connection status indicators (connecting, listening, speaking, error), call controls, and real-time transcripts.

### 1.4 Multilingual Support
- **Multilingual Voice Synthesis & Detection**:
  - Configure ElevenLabs agent with `eleven_multilingual_v2` voice models and automatic language detection rules.
  - Implement language-specific voice synthesis fallbacks for unsupported regional dialects and low-confidence audio inputs.
- **Dynamic System Prompts**:
  - Update system prompt instructions so the AI agent dynamically detects the caller's spoken language and responds in the same language.
- **Cross-Lingual Vector Embeddings**:
  - Utilize multilingual vector embeddings (`text-embedding-3-small` / `embed-multilingual-v3.0`) for cross-lingual knowledge retrieval regardless of input query language.
  - Tag knowledge chunks with `language` metadata (`"en"`, `"es"`, `"hi"`, etc.) for optional locale filtering.
- **Frontend Voice UI & Automatic Language Detection**:
  - Rely on automatic real-time speech language detection via ElevenLabs `eleven_multilingual_v2` without requiring manual UI dropdown selectors.
  - Render localized real-time speech-to-text (STT) transcripts with UTF-8 character encoding support.
- **Localized API Tool Responses**:
  - Format `POST /api/ai/tools/search-company-knowledge` tool responses with localized dates, timezones, and multi-language text payloads.

## 2. Non-Functional Requirements

### 2.1 Performance & Latency
- **Vector Search Latency**: Vector similarity search latency < 50ms for Top-5 chunk retrieval using HNSW indexing (`m=16`, `ef_construction=64`).
- **Tool Call Latency**: End-to-end tool call roundtrip < 400ms for `/api/ai/tools/search-company-knowledge`.
- **Query & Embedding Caching**: In-memory LRU cache layer yielding < 5ms response times on cache hits for frequent semantic queries.
- **Ingestion Pipeline Throughput**: Batch embedding request generation (batch size 100) with concurrent limits to process 1,000 documents in under 1 minute.
- **Frontend UI Render Performance**: Audio visualizer canvas rendering locked at 60 FPS without dropping frames or blocking main UI thread.
- **Bundle Size & Load Speed**: Next.js client bundle optimization via code-splitting and tree-shaking heavy dependencies to achieve First Contentful Paint (FCP) < 1.0s.

### 2.2 Security
- Server-side key storage (ElevenLabs API keys, database credentials, OpenAI keys must never be exposed to the browser).
- Server-Side Request Forgery (SSRF) protection on crawler: enforce strict domain allowlist (`keymouseit.com` only).
- Anti-Prompt Injection: Scraped text is sanitized and passed to the LLM inside strict data tags (`<reference_context>`).

### 2.3 Reliability & Failure Handling
- Centralized error handling distinguishing validation, database, external API, and embedding failures.
- Exponential backoff retry logic on transient external API errors.
