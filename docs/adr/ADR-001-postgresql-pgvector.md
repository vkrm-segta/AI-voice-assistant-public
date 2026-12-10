# ADR-001: Standardize Knowledge Database on PostgreSQL + pgvector

## Context
KeyMouse IT requires a vector-enabled database for semantic similarity search over company knowledge chunks. Alternatives include specialized vector databases such as Pinecone, Weaviate, Qdrant, or Milvus.

## Decision
We choose **PostgreSQL 16 with the `pgvector` extension** as the primary knowledge store.

## Rationale
1. **Single Source of Truth**: Relational business data (sources, versions, documents, jobs, gap logs) and vector embeddings reside in the exact same ACID database.
2. **Simplified Operational Overhead**: No secondary external cluster or SaaS vendor to manage.
3. **High Performance**: HNSW indexing in `pgvector` delivers sub-10ms similarity queries across tens of thousands of chunks.
4. **Cost Efficiency**: Runs in standard Postgres instances without recurring vector cloud fees.

## Consequences
- Requires PostgreSQL with `pgvector` extension installed (supplied via standard `pgvector/pgvector:pg16` Docker image).
