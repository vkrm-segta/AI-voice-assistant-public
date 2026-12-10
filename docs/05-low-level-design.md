# 05 - Low-Level Design (LLD)

## Directory & Package Module Structure

```text
apps/api/src/
├── modules/
│   ├── ai/
│   │   ├── ai.controller.ts
│   │   ├── ai.routes.ts
│   │   ├── ai.service.ts
│   │   └── dto/
│   │       └── search-knowledge.dto.ts
│   ├── knowledge/
│   │   ├── knowledge.repository.ts
│   │   ├── knowledge.service.ts
│   │   └── retrieval.service.ts
│   ├── ingestion/
│   │   ├── ingestion.service.ts
│   │   ├── adapters/
│   │   │   ├── website.adapter.ts
│   │   │   └── project-api.adapter.ts
│   │   ├── parsers/
│   │   │   ├── html.parser.ts
│   │   │   └── project.parser.ts
│   │   └── chunkers/
│   │       └── semantic.chunker.ts
│   └── projects/
│       ├── projects.client.ts
│       └── projects.types.ts
├── infrastructure/
│   ├── database/
│   │   ├── client.ts
│   │   ├── migrate.ts
│   │   └── migrations/
│   ├── embedding/
│   │   ├── embedding.interface.ts
│   │   └── openai.embedding.ts
│   ├── redis/
│   │   └── redis.client.ts
│   └── logging/
│       └── logger.ts
└── shared/
    ├── errors/
    │   ├── app-error.ts
    │   └── errorHandler.ts
    ├── validation/
    │   └── validate.middleware.ts
    └── types/
        └── index.ts
```

## Interface & Class Definitions

### 1. Ingestion Adapter Interface (`IngestionAdapter`)
```typescript
export interface IngestionAdapter {
  sourceType: 'website' | 'project_api' | 'manual';
  fetchDocuments(): Promise<NormalizedKnowledgeDocument[]>;
}

export interface NormalizedKnowledgeDocument {
  externalId?: string;
  source: 'website' | 'project_api' | 'manual';
  title: string;
  content: string;
  url?: string;
  documentType: string;
  metadata: Record<string, unknown>;
}
```

### 2. Semantic Chunker (`SemanticChunker`)
```typescript
export interface ChunkOptions {
  maxChunkSize: number; // e.g. 500 tokens / 2000 chars
  overlapSize: number;  // e.g. 50 tokens / 200 chars
}

export interface DocumentChunk {
  chunkIndex: number;
  content: string;
  tokenCount: number;
  metadata: Record<string, unknown>;
}
```

### 3. Embedding Provider Interface (`EmbeddingProvider`)
```typescript
export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}
```

### 4. Knowledge Retrieval Interface (`RetrievalService`)
```typescript
export interface SearchOptions {
  query: string;
  topK?: number;
  minScore?: number;
  versionId?: string;
  filters?: {
    source?: string;
    documentType?: string;
    category?: string;
  };
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  title: string;
  content: string;
  score: number;
  sourceUrl?: string;
  documentType: string;
  metadata: Record<string, unknown>;
}
```
