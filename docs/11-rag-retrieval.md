# 11 - RAG & Vector Retrieval Pipeline

## RAG Design & Query Lifecycle

The Retrieval-Augmented Generation (RAG) pipeline is designed for high precision, low latency (<50ms database lookup), and verifiable source attribution.

```text
[ User Voice Query ]
         │
         ▼
 1. Query Normalization & Trimming
         │
         ▼
 2. OpenAI Embedding Generation (text-embedding-3-small, 1536d)
         │
         ▼
 3. pgvector Cosine Distance Similarity Search (<=>)
    WHERE version_id = active_version_id
    LIMIT 5
         │
         ▼
 4. Distance-to-Similarity Score Conversion (score = 1 - distance)
         │
         ▼
 5. Minimum Similarity Score Filter (score >= 0.65)
         │
         ▼
 6. Context Assembly & Source Attribution Packaging
         │
         ▼
[ Return to ElevenLabs Tool Response ]
```

## SQL Query Implementation

```sql
SELECT 
    c.id,
    c.document_id,
    d.title,
    d.url AS source_url,
    d.document_type,
    c.content,
    c.metadata,
    1 - (c.embedding <=> $1::vector) AS similarity_score
FROM knowledge_chunks c
JOIN knowledge_documents d ON c.document_id = d.id
WHERE c.version_id = $2
  AND 1 - (c.embedding <=> $1::vector) >= $3
ORDER BY c.embedding <=> $1::vector ASC
LIMIT $4;
```

## Grounded Context Format Returned to ElevenLabs Tool

```json
{
  "query": "What mobile projects has KeyMouse IT built using React Native?",
  "found": true,
  "resultCount": 3,
  "context": "Source 1 [Tripovy - Travel, Marketplace]: KeyMouse IT built Tripovy using React Native and Node.js for flight booking in Bangladesh...\nSource 2 [Wooter Apparel]: KeyMouse IT developed customized platform using React Native...",
  "sources": [
    {
      "title": "Tripovy",
      "url": "https://tripovy.com/",
      "documentType": "project",
      "category": "Mobile",
      "techStack": "React Native, Node.js"
    }
  ]
}
```

## Fallback & Knowledge Gap Handling
If no chunks meet the minimum similarity threshold (`0.65`):
- `found` is set to `false`.
- A knowledge gap log is inserted into `knowledge_gap_logs`.
- The tool returns: `"No specific company information found in knowledge base for this query."`
- The system instructions direct ElevenLabs to inform the user politely: `"I don't have detailed information on that specific topic in KeyMouse IT's database. Would you like me to connect you with our team at info@keymouseit.com?"`
