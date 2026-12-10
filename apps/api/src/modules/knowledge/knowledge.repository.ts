import { query, dbPool } from '../../infrastructure/database/client.js';
import { 
  KnowledgeSource, 
  KnowledgeVersion, 
  KnowledgeDocument, 
  RetrievedChunk,
  KnowledgeSourceType,
  KnowledgeVersionStatus,
  DocumentType
} from '@keymouse/types';
import { DatabaseError } from '../../shared/errors/app-error.js';
import { logger } from '../../infrastructure/logging/logger.js';

export class KnowledgeRepository {
  public async getOrCreateSource(name: string, type: KnowledgeSourceType, baseUrl?: string): Promise<KnowledgeSource> {
    try {
      const existing = await query<KnowledgeSource>(
        'SELECT id, name, type, base_url as "baseUrl", created_at as "createdAt" FROM knowledge_sources WHERE type = $1 LIMIT 1',
        [type]
      );

      if (existing.rows.length > 0) {
        return existing.rows[0];
      }

      const res = await query<KnowledgeSource>(
        'INSERT INTO knowledge_sources (name, type, base_url) VALUES ($1, $2, $3) RETURNING id, name, type, base_url as "baseUrl", created_at as "createdAt"',
        [name, type, baseUrl]
      );
      return res.rows[0];
    } catch (err: any) {
      logger.error('Failed to get/create knowledge source', { error: err.message, type });
      throw new DatabaseError(`Source creation error: ${err.message}`);
    }
  }

  public async createVersion(sourceId: string): Promise<KnowledgeVersion> {
    try {
      const countRes = await query<{ max: number }>(
        'SELECT COALESCE(MAX(version_number), 0) as max FROM knowledge_versions WHERE source_id = $1',
        [sourceId]
      );
      const nextVersion = Number(countRes.rows[0].max) + 1;

      const res = await query<KnowledgeVersion>(
        `INSERT INTO knowledge_versions (source_id, version_number, status, stats) 
         VALUES ($1, $2, 'draft', '{}'::jsonb) 
         RETURNING id, source_id as "sourceId", version_number as "versionNumber", status, stats, created_at as "createdAt"`,
        [sourceId, nextVersion]
      );
      return res.rows[0];
    } catch (err: any) {
      logger.error('Failed to create version', { error: err.message, sourceId });
      throw new DatabaseError(`Version creation error: ${err.message}`);
    }
  }

  public async updateVersionStatus(versionId: string, status: KnowledgeVersionStatus, stats?: Record<string, unknown>): Promise<void> {
    try {
      await query(
        'UPDATE knowledge_versions SET status = $1, stats = COALESCE($2::jsonb, stats) WHERE id = $3',
        [status, stats ? JSON.stringify(stats) : null, versionId]
      );
    } catch (err: any) {
      logger.error('Failed to update version status', { error: err.message, versionId, status });
      throw new DatabaseError(`Version status update error: ${err.message}`);
    }
  }

  public async activateVersion(sourceId: string, versionId: string): Promise<void> {
    const client = await dbPool.connect();
    try {
      await client.query('BEGIN');
      // Archive current active versions for this source
      await client.query(
        "UPDATE knowledge_versions SET status = 'archived' WHERE source_id = $1 AND status = 'active'",
        [sourceId]
      );
      // Activate target version
      await client.query(
        "UPDATE knowledge_versions SET status = 'active', activated_at = CURRENT_TIMESTAMP WHERE id = $1",
        [versionId]
      );
      await client.query('COMMIT');
    } catch (err: any) {
      await client.query('ROLLBACK');
      logger.error('Failed to activate version', { error: err.message, versionId });
      throw new DatabaseError(`Version activation error: ${err.message}`);
    } finally {
      client.release();
    }
  }

  public async getActiveVersionId(sourceId?: string): Promise<string | null> {
    try {
      let sql = "SELECT id FROM knowledge_versions WHERE status = 'active'";
      const params: any[] = [];
      if (sourceId) {
        sql += " AND source_id = $1";
        params.push(sourceId);
      }
      sql += " ORDER BY activated_at DESC LIMIT 1";

      const res = await query<{ id: string }>(sql, params);
      return res.rows.length > 0 ? res.rows[0].id : null;
    } catch (err: any) {
      logger.error('Failed to get active version ID', { error: err.message });
      return null;
    }
  }

  public async getAllActiveVersionIds(): Promise<string[]> {
    try {
      const res = await query<{ id: string }>(
        "SELECT id FROM knowledge_versions WHERE status = 'active'"
      );
      return res.rows.map(r => r.id);
    } catch (err: any) {
      logger.error('Failed to get all active version IDs', { error: err.message });
      return [];
    }
  }

  public async createDocument(doc: {
    sourceId: string;
    versionId: string;
    externalId?: string;
    url?: string;
    title: string;
    content: string;
    contentHash: string;
    documentType: DocumentType;
    language?: string;
    metadata?: Record<string, unknown>;
  }): Promise<KnowledgeDocument> {
    try {
      const res = await query<KnowledgeDocument>(
        `INSERT INTO knowledge_documents 
         (source_id, version_id, external_id, url, title, content, content_hash, document_type, language, metadata) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
         RETURNING id, source_id as "sourceId", version_id as "versionId", external_id as "externalId", url, title, content, content_hash as "contentHash", document_type as "documentType", language, metadata, created_at as "createdAt"`,
        [
          doc.sourceId,
          doc.versionId,
          doc.externalId || null,
          doc.url || null,
          doc.title,
          doc.content,
          doc.contentHash,
          doc.documentType,
          doc.language || 'en',
          JSON.stringify(doc.metadata || {})
        ]
      );
      return res.rows[0];
    } catch (err: any) {
      logger.error('Failed to create document', { error: err.message, title: doc.title });
      throw new DatabaseError(`Document insert error: ${err.message}`);
    }
  }

  public async createChunks(chunks: Array<{
    documentId: string;
    versionId: string;
    chunkIndex: number;
    content: string;
    tokenCount: number;
    embedding: number[];
    metadata: Record<string, unknown>;
  }>): Promise<void> {
    if (!chunks.length) return;

    const client = await dbPool.connect();
    try {
      await client.query('BEGIN');
      for (const chunk of chunks) {
        const vectorStr = `[${chunk.embedding.join(',')}]`;
        await client.query(
          `INSERT INTO knowledge_chunks 
           (document_id, version_id, chunk_index, content, token_count, embedding, metadata) 
           VALUES ($1, $2, $3, $4, $5, $6::vector, $7)`,
          [
            chunk.documentId,
            chunk.versionId,
            chunk.chunkIndex,
            chunk.content,
            chunk.tokenCount,
            vectorStr,
            JSON.stringify(chunk.metadata)
          ]
        );
      }
      await client.query('COMMIT');
    } catch (err: any) {
      await client.query('ROLLBACK');
      logger.error('Failed to create chunks batch', { error: err.message, count: chunks.length });
      throw new DatabaseError(`Chunks batch insert error: ${err.message}`);
    } finally {
      client.release();
    }
  }

  public async searchChunksVector(
    queryVector: number[],
    versionIds: string[],
    topK = 5,
    minScore = 0.65
  ): Promise<RetrievedChunk[]> {
    if (!versionIds.length) return [];

    try {
      const vectorStr = `[${queryVector.join(',')}]`;
      const res = await query<any>(
        `SELECT 
           c.id,
           c.document_id as "documentId",
           d.title,
           d.url as "sourceUrl",
           d.document_type as "documentType",
           c.content,
           c.metadata,
           (1 - (c.embedding <=> $1::vector)) as score
         FROM knowledge_chunks c
         JOIN knowledge_documents d ON c.document_id = d.id
         WHERE c.version_id = ANY($2::uuid[])
           AND (1 - (c.embedding <=> $1::vector)) >= $3
         ORDER BY c.embedding <=> $1::vector ASC
         LIMIT $4`,
        [vectorStr, versionIds, minScore, topK]
      );

      return res.rows.map(r => ({
        id: r.id,
        documentId: r.documentId,
        title: r.title,
        content: r.content,
        score: Number(r.score),
        sourceUrl: r.sourceUrl,
        documentType: r.documentType,
        metadata: r.metadata || {}
      }));
    } catch (err: any) {
      logger.error('Vector search failed', { error: err.message });
      throw new DatabaseError(`Vector search query error: ${err.message}`);
    }
  }

  public async logKnowledgeGap(question: string, highestScore?: number, sessionId?: string): Promise<void> {
    try {
      await query(
        'INSERT INTO knowledge_gap_logs (question, highest_score, session_id) VALUES ($1, $2, $3)',
        [question, highestScore || null, sessionId || null]
      );
    } catch (err: any) {
      logger.error('Failed to log knowledge gap', { error: err.message, question });
    }
  }

  public async findDocumentByContentHash(contentHash: string): Promise<KnowledgeDocument | null> {
    try {
      const res = await query<KnowledgeDocument>(
        `SELECT kd.id, kd.source_id as "sourceId", kd.version_id as "versionId", kd.external_id as "externalId",
                kd.title, kd.content, kd.content_hash as "contentHash", kd.document_type as "documentType",
                kd.created_at as "createdAt"
         FROM knowledge_documents kd
         JOIN knowledge_versions kv ON kd.version_id = kv.id
         WHERE kd.content_hash = $1 AND kv.status IN ('active', 'ready')
         LIMIT 1`,
        [contentHash]
      );
      return res.rows.length > 0 ? res.rows[0] : null;
    } catch (err: any) {
      logger.error('Failed to find document by content hash', { error: err.message, contentHash });
      return null;
    }
  }

  public async getAllActiveDocuments(): Promise<Array<{
    id: string;
    title: string;
    documentType: string;
    sourceName: string;
    chunkCount: number;
    createdAt: string;
  }>> {
    try {
      const res = await query<any>(
        `SELECT 
           d.id,
           d.title,
           d.document_type as "documentType",
           s.name as "sourceName",
           COUNT(c.id)::int as "chunkCount",
           d.created_at as "createdAt"
         FROM knowledge_documents d
         JOIN knowledge_sources s ON d.source_id = s.id
         JOIN knowledge_versions v ON d.version_id = v.id
         LEFT JOIN knowledge_chunks c ON c.document_id = d.id
         WHERE v.status = 'active'
         GROUP BY d.id, d.title, d.document_type, s.name, d.created_at
         ORDER BY d.created_at DESC`
      );
      return res.rows;
    } catch (err: any) {
      logger.error('Failed to fetch active documents list', { error: err.message });
      throw new DatabaseError(`Fetch active documents error: ${err.message}`);
    }
  }

  public async deleteDocument(documentId: string): Promise<boolean> {
    try {
      const res = await query('DELETE FROM knowledge_documents WHERE id = $1', [documentId]);
      return (res.rowCount ?? 0) > 0;
    } catch (err: any) {
      logger.error('Failed to delete document', { error: err.message, documentId });
      throw new DatabaseError(`Document deletion error: ${err.message}`);
    }
  }

  public async getStats(): Promise<Record<string, unknown>> {
    try {
      const docsRes = await query<{ count: string }>('SELECT COUNT(*) as count FROM knowledge_documents');
      const chunksRes = await query<{ count: string }>('SELECT COUNT(*) as count FROM knowledge_chunks');
      const versionsRes = await query<any>('SELECT id, status, version_number as "versionNumber", created_at as "createdAt" FROM knowledge_versions');
      const gapLogsRes = await query<{ count: string }>('SELECT COUNT(*) as count FROM knowledge_gap_logs');

      return {
        totalDocuments: Number(docsRes.rows[0].count),
        totalChunks: Number(chunksRes.rows[0].count),
        totalKnowledgeGaps: Number(gapLogsRes.rows[0].count),
        versions: versionsRes.rows
      };
    } catch (err: any) {
      logger.error('Failed to get knowledge stats', { error: err.message });
      return {};
    }
  }
}
