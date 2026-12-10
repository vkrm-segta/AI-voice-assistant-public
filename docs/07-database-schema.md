# 07 - Database Schema & Migrations

## PostgreSQL + pgvector Schema SQL

The schema utilizes standard UUID primary keys, JSONB metadata fields, and `pgvector` extensions.

```sql
-- Enable vector extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Knowledge Sources Table
CREATE TABLE IF NOT EXISTS knowledge_sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('website', 'project_api', 'manual')),
    base_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Knowledge Versions Table
CREATE TABLE IF NOT EXISTS knowledge_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id UUID NOT NULL REFERENCES knowledge_sources(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('draft', 'processing', 'ready', 'active', 'failed', 'archived')),
    stats JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    activated_at TIMESTAMP WITH TIME ZONE
);

CREATE UNIQUE INDEX idx_knowledge_versions_active 
ON knowledge_versions(source_id) 
WHERE status = 'active';

-- 3. Knowledge Documents Table
CREATE TABLE IF NOT EXISTS knowledge_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_id UUID NOT NULL REFERENCES knowledge_sources(id) ON DELETE CASCADE,
    version_id UUID NOT NULL REFERENCES knowledge_versions(id) ON DELETE CASCADE,
    external_id VARCHAR(255),
    url TEXT,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    content_hash VARCHAR(64) NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    language VARCHAR(10) DEFAULT 'en',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_knowledge_docs_version ON knowledge_documents(version_id);
CREATE INDEX idx_knowledge_docs_hash ON knowledge_documents(content_hash);

-- 4. Knowledge Chunks Table with Vector Embeddings
CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
    version_id UUID NOT NULL REFERENCES knowledge_versions(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    token_count INTEGER NOT NULL,
    embedding vector(1536),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_knowledge_chunks_version ON knowledge_chunks(version_id);

-- HNSW Vector Index for Cosine Similarity
CREATE INDEX idx_knowledge_chunks_embedding_hnsw 
ON knowledge_chunks 
USING hnsw (embedding vector_cosine_ops);

-- 5. Ingestion Jobs Table
CREATE TABLE IF NOT EXISTS knowledge_ingestion_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version_id UUID NOT NULL REFERENCES knowledge_versions(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    logs JSONB DEFAULT '[]'::jsonb,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 6. Knowledge Gap Logs Table
CREATE TABLE IF NOT EXISTS knowledge_gap_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id VARCHAR(255),
    question TEXT NOT NULL,
    highest_score FLOAT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Migration Tooling
Database migrations are managed via TypeScript migration scripts inside `apps/api/src/infrastructure/database/migrations` executed by `pnpm db:migrate`.
