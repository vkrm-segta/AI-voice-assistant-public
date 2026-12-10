# 24 - Architectural Decisions & Tradeoffs

## Key Technical Tradeoffs

### 1. PostgreSQL + pgvector vs. Standalone Vector Database (Pinecone / Weaviate)
- **Decision**: PostgreSQL + pgvector.
- **Why**: Keeps system simple, operational complexity low, transaction boundaries unified. Relational metadata, documents, versions, and vector embeddings reside in one ACID-compliant database.

### 2. Owned Database Source of Truth vs. ElevenLabs Knowledge Base
- **Decision**: Owned PostgreSQL + pgvector Database.
- **Why**: Prevents vendor lock-in, enables custom filtering, trace attribution, knowledge gap logging, and instant rollback.

### 3. Controlled One-Time Ingestion vs. Continuous Scraping
- **Decision**: Controlled One-Time Ingestion CLI.
- **Why**: Company website and past projects do not change continuously. Eliminates unexpected crawling fees, scraper instability, and rate-limiting issues.

### 4. Monorepo with Separate Express API vs. Pure Next.js API Routes
- **Decision**: pnpm Monorepo with dedicated Express API (`apps/api`).
- **Why**: Separates tool server execution lifecycle from frontend UI rendering, simplifies integration testing, and allows background CLI ingestion adapters to share domain modules cleanly.
