# 15 - Express Backend API Specification

## Express API Service Architecture (`apps/api`)

The backend API service handles tool invocations, ingestion commands, health checks, knowledge inspection, and observability.

## API Endpoints

### 1. Public / Operational Endpoints
- `GET /health` - Service health status (DB connection, version status).
- `GET /ready` - Kubernetes / deployment readiness probe.

### 2. AI Tool Endpoint (Called by ElevenLabs Agent)
- `POST /api/ai/tools/search-company-knowledge`
  - **Auth**: Header `X-Api-Key` matching `ELEVENLABS_TOOL_SECRET`.
  - **Body**: `{ "query": "What mobile apps has KeyMouse IT developed?" }`
  - **Response 200**:
    ```json
    {
      "found": true,
      "context": "Source: Tripovy (Mobile, Travel). KeyMouse IT developed Tripovy...",
      "sources": [
        { "title": "Tripovy", "url": "https://tripovy.com/", "documentType": "project" }
      ]
    }
    ```

### 3. Ingestion & Operational Endpoints
- `POST /api/ingestion/website` - Trigger one-time website ingestion.
- `POST /api/ingestion/projects` - Trigger one-time project API ingestion.
- `POST /api/ingestion/all` - Trigger full ingestion pipeline.
- `GET /api/knowledge/versions` - List knowledge versions.
- `GET /api/knowledge/stats` - Get summary stats (total documents, chunks, active version).
- `GET /api/knowledge/gaps` - Inspect recorded knowledge gap queries.

## Request Middleware Chain
1. **Request Logger Middleware**: Generates unique `request_id` (UUIDv4) and logs request start/completion metrics.
2. **Security & CORS Middleware**: Enforces CORS origin restrictions and security headers (Helmet).
3. **Zod Validation Middleware**: Validates request body against strict TypeScript Zod schemas.
4. **Authentication Middleware**: Verifies tool tokens on `/api/ai/tools/*` endpoints.
5. **Central Error Handler**: Catches standard and domain errors, converting them to structured JSON responses.
