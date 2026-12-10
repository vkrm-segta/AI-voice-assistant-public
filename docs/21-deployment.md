# 21 - Production Deployment Architecture

## Architecture Topology

```text
                                Internet
                                   │
                     ┌─────────────┴─────────────┐
                     ▼                           ▼
            Next.js Frontend            Express Backend API
            (Vercel / Docker)           (Node.js App Service)
                     │                           │
                     │                           ▼
                     │                 PostgreSQL 16 + pgvector
                     │                 (Managed RDS / Supabase / Railway)
                     │
                     └──────── ElevenLabs Agent ────────┘
```

## Production Checklist
1. Enable SSL/TLS for all external endpoints (`https://`).
2. Set `NODE_ENV=production`.
3. Configure `ELEVENLABS_TOOL_SECRET` header verification on backend API.
4. Verify database HNSW indexes on `knowledge_chunks(embedding)`.
5. Run complete initial ingestion script (`pnpm ingest:all`).
6. Perform automated health check validation (`GET /health`).
