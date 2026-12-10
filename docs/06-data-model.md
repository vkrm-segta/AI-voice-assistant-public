# 06 - Data Model

## Data Model & Domain Entities

The core knowledge system model abstracts sources, versions, documents, chunks, embeddings, ingestion jobs, conversational sessions, messages, tool calls, and knowledge gap logs.

```mermaid
erDiagram
    KNOWLEDGE_SOURCES ||--o{ KNOWLEDGE_VERSIONS : has
    KNOWLEDGE_VERSIONS ||--o{ KNOWLEDGE_DOCUMENTS : contains
    KNOWLEDGE_VERSIONS ||--o{ KNOWLEDGE_INGESTION_JOBS : runs
    KNOWLEDGE_DOCUMENTS ||--o{ KNOWLEDGE_CHUNKS : splits_into
    AI_SESSIONS ||--o{ AI_MESSAGES : contains
    AI_SESSIONS ||--o{ AI_TOOL_CALLS : invokes
    AI_SESSIONS ||--o{ KNOWLEDGE_GAP_LOGS : records

    KNOWLEDGE_SOURCES {
        uuid id PK
        string name
        string type "website | project_api | manual"
        string base_url
        timestamp created_at
    }

    KNOWLEDGE_VERSIONS {
        uuid id PK
        uuid source_id FK
        integer version_number
        string status "draft | processing | ready | active | failed | archived"
        jsonb stats
        timestamp created_at
        timestamp activated_at
    }

    KNOWLEDGE_DOCUMENTS {
        uuid id PK
        uuid source_id FK
        uuid version_id FK
        string external_id
        string url
        string title
        text content
        string content_hash
        string document_type "about | service | project | case_study | privacy | terms | blog"
        string language
        jsonb metadata
        timestamp created_at
    }

    KNOWLEDGE_CHUNKS {
        uuid id PK
        uuid document_id FK
        uuid version_id FK
        integer chunk_index
        text content
        integer token_count
        vector embedding "1536 dimensions"
        jsonb metadata
        timestamp created_at
    }

    KNOWLEDGE_GAP_LOGS {
        uuid id PK
        uuid session_id FK
        text question
        float highest_score
        timestamp created_at
    }
```

## Entity Type Declarations (`packages/types/src/index.ts`)

```typescript
export type KnowledgeSourceType = 'website' | 'project_api' | 'manual';

export type KnowledgeVersionStatus =
  | 'draft'
  | 'processing'
  | 'ready'
  | 'active'
  | 'failed'
  | 'archived';

export type DocumentType =
  | 'about'
  | 'service'
  | 'project'
  | 'case_study'
  | 'privacy'
  | 'terms'
  | 'blog'
  | 'other';

export interface KnowledgeDocument {
  id: string;
  sourceId: string;
  versionId: string;
  externalId?: string;
  url?: string;
  title: string;
  content: string;
  contentHash: string;
  documentType: DocumentType;
  language: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}
```
