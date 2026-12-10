# 25 - Future Improvements & Roadmap

## Post-V1 Expansion Roadmap

1. **Hybrid Keyword + Vector Search (BM25 + pgvector)**:
   - Combine PostgreSQL full-text search (`tsvector`) with vector cosine similarity using Reciprocal Rank Fusion (RRF) for improved acronym and specialized product name retrieval.
2. **Interactive Lead Capture & Appointment Booking Tool**:
   - Introduce secondary server tools (`create_consultation_lead`, `book_meeting`) so the AI assistant can collect user contact info and schedule meetings directly during voice sessions.
3. **Automated Continuous Re-Ingestion Webhooks**:
   - Webhook trigger from CMS/Admin panel on project update to re-ingest single document versions incrementally without full site re-crawls.
