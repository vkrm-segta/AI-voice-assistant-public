# 19 - Testing Strategy

## Test Suite Architecture

The codebase enforces testing across Unit, Integration, Ingestion, and AI Evaluation levels using Vitest / Jest.

```text
Test Category       Target Components                              Tooling
────────────────────────────────────────────────────────────────────────────────
Unit Tests          URL Normalizer, HTML Parser, Semantic Chunker,  Vitest
                    Zod Schemas, SHA-256 Hash Generator

Integration Tests   Database Repository, pgvector Cosine Search,     Vitest + Test DB
                    Express API Tool Endpoints

Ingestion Tests     WebsiteIngestionAdapter, ProjectDataAdapter     Mock Fixtures

AI Evaluation       Golden Dataset (30+ questions)                 Evaluation Harness
```

## Running Tests

```bash
# Run unit tests
pnpm test

# Run integration tests against test database
pnpm test:integration

# Run AI Golden Dataset evaluation
pnpm eval:ai
```
