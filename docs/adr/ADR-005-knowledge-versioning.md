# ADR-005: Knowledge Versioning Strategy

## Context
When re-running site or project ingestion, the system must update company knowledge without causing service interruptions or data corruption during active search queries.

## Decision
We implement a **versioned knowledge state machine** in `knowledge_versions` (`draft` -> `processing` -> `ready` -> `active` -> `archived`).

## Rationale
1. **Zero-Downtime Re-ingestion**: New ingestion jobs build documents and embeddings under a `draft` version while the production retriever continues reading the currently `active` version.
2. **Instant Rollback**: If a new version exhibits ingestion errors, the previous active version remains unaffected or can be reactivated instantaneously via database status update.
3. **Atomic Activation**: Version switching is performed in a single ACID database transaction.

## Consequences
- Requires filtering all runtime chunk queries by `version_id = active_version_id`.
