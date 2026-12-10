# 18 - Observability & Knowledge Gap Logging

## Structured Logging & Metrics

The system uses `Winston` for structured JSON log formatting.

### 1. Log Context Parameters
Every request log includes:
- `timestamp` (ISO-8601)
- `request_id` (UUIDv4)
- `conversation_id` (ElevenLabs / Session ID)
- `ingestion_job_id` (For ingestion pipeline executions)
- `knowledge_version_id` (Active knowledge version)
- `duration_ms` (Latency metric)

### 2. Sample Structured Log Output
```json
{
  "timestamp": "2026-08-12T15:46:12.304Z",
  "level": "info",
  "message": "Knowledge search completed",
  "requestId": "req_8f1b2c3d4e5f",
  "conversationId": "conv_99182a",
  "query": "What technologies are used in Strumming Magician?",
  "found": true,
  "topScore": 0.892,
  "chunkCount": 3,
  "durationMs": 38.4
}
```

## Knowledge Gap Logging & Feedback Loop
When `search_company_knowledge` receives a query whose highest vector similarity score falls below `0.65`:
1. The system inserts an entry into `knowledge_gap_logs`:
   ```sql
   INSERT INTO knowledge_gap_logs (session_id, question, highest_score) 
   VALUES ($1, $2, $3);
   ```
2. Administrators review top knowledge gaps via `GET /api/knowledge/gaps`.
3. Gaps inform subsequent documentation additions to `keymouseit.com` or manual knowledge base entries.
