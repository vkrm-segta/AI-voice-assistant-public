# ADR-006: Dedicated Project API Ingestion Adapter

## Context
Project information is exposed as a JSON REST API at `http://110.225.254.164:3007/api/projects`.

## Decision
We create a dedicated **`ProjectDataIngestionAdapter`** that communicates directly with the JSON API rather than scraping HTML pages.

## Rationale
1. **Structured Data Preservation**: JSON exposes exact fields (`name`, `description`, `category`, `tech_stacks`, `url`, `country`, `niche`, `testimonial`) directly.
2. **Schema Validation**: Using Zod (`ProjectApiSchema`), external API responses are strictly validated before ingestion.
3. **Normalized Output**: Transforms structured JSON objects into unified `NormalizedKnowledgeDocument` records compatible with standard chunking and vector embedding pipelines.

## Consequences
- Requires network access to `http://110.225.254.164:3007/api/projects` during CLI ingestion execution.
