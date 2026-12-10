# 12 - Vector Embeddings Architecture

## Provider & Model Selection

- **Primary Model**: OpenAI `text-embedding-3-small`
- **Vector Dimensions**: 1536
- **Distance Metric**: Cosine Similarity (`vector_cosine_ops` in pgvector)
- **Token Limit per Input**: 8,191 tokens

## Abstraction Layer (`EmbeddingProvider`)

To ensure vendor neutrality and prevent hard-coupling to OpenAI, the system enforces a strict provider interface:

```typescript
export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
  getDimension(): number;
  getProviderName(): string;
}
```

## Batching, Rate Limiting & Cost Management

1. **Batching Strategy**:
   - Ingestion batch size: 50 chunks per API call to minimize HTTP overhead.
   - Automatic retry with exponential backoff on 429 (Rate Limit) or 5xx server errors.
2. **Cost Calculation**:
   - Website content ~ 142 chunks (~ 45,000 tokens).
   - Project API content ~ 320 chunks (~ 96,000 tokens).
   - Total one-time ingestion cost for OpenAI `text-embedding-3-small` @ $0.02 / 1M tokens: < $0.005 USD per complete ingestion run.

## Vector Indexing Strategy
- **Index Type**: HNSW (Hierarchical Navigable Small World) index in PostgreSQL pgvector.
- **Parameters**: `m = 16`, `ef_construction = 64`.
- **Performance**: High query throughput (< 10ms execution on 1,000 to 100,000 chunks).
