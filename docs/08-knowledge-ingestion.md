# 08 - Knowledge Ingestion Pipeline

## Ingestion Overview

The Knowledge Ingestion Subsystem processes raw data from both `WebsiteIngestionAdapter` and `ProjectDataIngestionAdapter`, normalizes them into unified `NormalizedKnowledgeDocument` objects, performs content hashing, creates chunk hierarchies, generates OpenAI vector embeddings, and commits them transactionally to `knowledge_chunks`.

## Pipeline Stages

```text
[ Source Data (HTML / API JSON) ]
              │
              ▼
    1. Adapter Ingestion
              │
              ▼
    2. HTML Parsing & Noise Stripping
              │
              ▼
    3. Document Normalization & SHA-256 Hashing
              │
              ▼
    4. Document Type Classification
              │
              ▼
    5. Semantic Chunking (300-500 tokens)
              │
              ▼
    6. Batch OpenAI Embedding Generation (1536d)
              │
              ▼
    7. Database Transaction Commit & Version Activation
```

## Content Hashing & Deduplication
To maintain reproducibility and prevent redundant document creation across ingestion runs:
- Calculate `SHA-256` digest over `normalizedContent`.
- Store `content_hash` in `knowledge_documents`.
- Skip chunking/embedding step if `content_hash` matches existing active document in current source.

## Ingestion Execution Reports
Upon completion of ingestion (`pnpm ingest:all`), the system generates an execution summary:

```text
==================================================
           KEYMOUSE IT INGESTION REPORT           
==================================================
Timestamp: 2026-08-12T15:45:00Z
Knowledge Version: 2 (Active)

[Website Source: https://keymouseit.com]
URLs Discovered: 10
URLs Processed: 10
URLs Skipped: 0
Documents Created: 10
Chunks Created: 142
Embeddings Generated: 142

[Project API Source: http://110.225.254.164:3007/api/projects]
Projects Fetched: 55
Valid Projects: 55
Invalid/Skipped: 0
Documents Created: 55
Chunks Created: 320
Embeddings Generated: 320

Total Ingestion Time: 12.4s
Errors: 0
Status: SUCCESS
==================================================
```
