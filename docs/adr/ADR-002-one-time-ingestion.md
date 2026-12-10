# ADR-002: Implement Controlled One-Time Ingestion Architecture

## Context
The AI assistant must reflect KeyMouse IT's company capabilities and past project portfolio. We evaluated continuous site crawling vs. controlled one-time ingestion.

## Decision
We enforce **controlled one-time out-of-band ingestion** via CLI commands (`pnpm ingest:all`). Continuous runtime crawling is explicitly prohibited for V1.

## Rationale
1. **Source Stability & Performance**: Scraping websites at runtime adds seconds of latency and creates runtime failure points if external sites experience downtime.
2. **Predictable Data Models**: Data is cleaned, normalized, validated, and embedded once.
3. **Owned Source of Truth**: Our PostgreSQL + pgvector database remains the stable authority for all AI queries.

## Consequences
- Site or project updates require running `pnpm ingest:all` to produce a new active knowledge version.
