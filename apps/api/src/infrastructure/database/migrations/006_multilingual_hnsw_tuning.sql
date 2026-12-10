-- Add language column to knowledge_chunks if not present
ALTER TABLE knowledge_chunks 
ADD COLUMN IF NOT EXISTS language VARCHAR(10) DEFAULT 'en';

-- Create index on language column for locale-filtered semantic searches
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_language 
ON knowledge_chunks(language);

-- Ensure HNSW Vector Index is created with optimized search parameters
DROP INDEX IF EXISTS idx_knowledge_chunks_embedding_hnsw;

CREATE INDEX idx_knowledge_chunks_embedding_hnsw 
ON knowledge_chunks 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);
