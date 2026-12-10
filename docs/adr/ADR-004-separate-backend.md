# ADR-004: Separate Express API Service from Next.js Application

## Context
We evaluated embedding all backend business logic, vector search, and ingestion CLI adapters directly inside Next.js API routes vs. creating a standalone Express API service (`apps/api`).

## Decision
We adopt a **dedicated Node.js + Express backend service (`apps/api`)** alongside the Next.js frontend (`apps/web`) in a pnpm monorepo.

## Rationale
1. **Clean Service Boundaries**: Ingestion pipelines, vector repositories, and tool endpoints operate independently from Next.js SSR/rendering lifecycles.
2. **Reusable Module Architecture**: Shared domain packages (`packages/types`, `packages/validation`, `packages/config`) can be safely imported by both CLI scripts and API controllers.
3. **Optimized API Execution**: Express server startup and database pool management are persistent and highly performant for incoming tool webhooks.

## Consequences
- Requires running both frontend (`pnpm --filter web dev`) and backend (`pnpm --filter api dev`) services during local development.
