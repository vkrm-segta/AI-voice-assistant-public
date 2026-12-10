import crypto from 'crypto';
import { WebsiteIngestionAdapter } from './adapters/website.adapter.js';
import { ProjectDataIngestionAdapter } from './adapters/project-api.adapter.js';
import { UploadIngestionAdapter } from './adapters/upload.adapter.js';
import { SemanticChunker } from './chunkers/semantic.chunker.js';
import { KnowledgeRepository } from '../knowledge/knowledge.repository.js';
import { EmbeddingProvider } from '../../infrastructure/embedding/embedding.interface.js';
import { OpenAIEmbeddingProvider } from '../../infrastructure/embedding/openai.embedding.js';
import { NormalizedKnowledgeDocument, KnowledgeSourceType } from '@keymouse/types';
import { logger } from '../../infrastructure/logging/logger.js';
import { CONFIG } from '@keymouse/config';

export interface IngestionReport {
  sourceType: KnowledgeSourceType;
  versionNumber: number;
  documentsCreated: number;
  chunksCreated: number;
  embeddingsGenerated: number;
  durationMs: number;
  status: 'SUCCESS' | 'FAILED';
}

export interface UploadIngestionResult {
  success: boolean;
  isDuplicate: boolean;
  documentTitle: string;
  chunksCreated: number;
  embeddingsGenerated: number;
  message: string;
}

export class IngestionService {
  private repository: KnowledgeRepository;
  private chunker: SemanticChunker;
  private embeddingProvider: EmbeddingProvider;
  private websiteAdapter: WebsiteIngestionAdapter;
  private projectAdapter: ProjectDataIngestionAdapter;
  private uploadAdapter: UploadIngestionAdapter;

  constructor(
    repository?: KnowledgeRepository,
    embeddingProvider?: EmbeddingProvider,
    chunker?: SemanticChunker
  ) {
    this.repository = repository || new KnowledgeRepository();
    this.embeddingProvider = embeddingProvider || new OpenAIEmbeddingProvider();
    this.chunker = chunker || new SemanticChunker();
    this.websiteAdapter = new WebsiteIngestionAdapter();
    this.projectAdapter = new ProjectDataIngestionAdapter();
    this.uploadAdapter = new UploadIngestionAdapter();
  }

  public async ingestUploadedFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string
  ): Promise<UploadIngestionResult> {
    const normDoc = await this.uploadAdapter.processUploadedFile(fileBuffer, originalName, mimeType);
    const contentHash = this.computeHash(normDoc.content);

    // DEDUPLICATION CHECK: Check if document with identical SHA-256 content hash exists
    const existingDoc = await this.repository.findDocumentByContentHash(contentHash);
    if (existingDoc) {
      logger.info(`Deduplication triggered: document "${originalName}" has identical content to "${existingDoc.title}"`);
      return {
        success: true,
        isDuplicate: true,
        documentTitle: existingDoc.title,
        chunksCreated: 0,
        embeddingsGenerated: 0,
        message: `This document ("${existingDoc.title}") is already in the AI Knowledge Base. No duplicate created.`
      };
    }

    // Get or create source "Manual Uploads"
    const source = await this.repository.getOrCreateSource('Manual Uploads', 'manual');
    let versionId = await this.repository.getActiveVersionId(source.id);

    // If no active version for manual uploads, create and activate one
    if (!versionId) {
      const version = await this.repository.createVersion(source.id);
      await this.repository.updateVersionStatus(version.id, 'ready', { count: 1 });
      await this.repository.activateVersion(source.id, version.id);
      versionId = version.id;
    }

    // Insert Document
    const createdDoc = await this.repository.createDocument({
      sourceId: source.id,
      versionId,
      externalId: normDoc.externalId,
      url: normDoc.url,
      title: normDoc.title,
      content: normDoc.content,
      contentHash,
      documentType: normDoc.documentType,
      metadata: normDoc.metadata
    });

    // Chunk Document
    const rawChunks = this.chunker.chunkDocument(normDoc.content, {
      sourceUrl: normDoc.url,
      documentTitle: normDoc.title,
      documentType: normDoc.documentType,
      ...normDoc.metadata
    });

    if (!rawChunks.length) {
      return {
        success: true,
        isDuplicate: false,
        documentTitle: normDoc.title,
        chunksCreated: 0,
        embeddingsGenerated: 0,
        message: 'Document saved, but no chunks generated.'
      };
    }

    // Batch Embeddings
    const texts = rawChunks.map(c => c.content);
    const embeddings = await this.embeddingProvider.embedBatch(texts);

    const chunksToInsert = rawChunks.map((c, idx) => ({
      documentId: createdDoc.id,
      versionId,
      chunkIndex: c.chunkIndex,
      content: c.content,
      tokenCount: c.tokenCount,
      embedding: embeddings[idx],
      metadata: c.metadata
    }));

    await this.repository.createChunks(chunksToInsert);

    logger.info(`Successfully ingested uploaded file "${originalName}" as "${normDoc.title}"`, {
      chunks: rawChunks.length,
      embeddings: embeddings.length
    });

    return {
      success: true,
      isDuplicate: false,
      documentTitle: normDoc.title,
      chunksCreated: rawChunks.length,
      embeddingsGenerated: embeddings.length,
      message: `Document "${normDoc.title}" successfully indexed with ${rawChunks.length} knowledge chunks!`
    };
  }

  public async ingestWebsite(): Promise<IngestionReport> {
    return this.runIngestionPipeline('website', 'KeyMouse IT Website', () => this.websiteAdapter.fetchDocuments());
  }

  public async ingestProjects(): Promise<IngestionReport> {
    return this.runIngestionPipeline('project_api', 'KeyMouse IT Project API', () => this.projectAdapter.fetchDocuments());
  }

  public async ingestAll(): Promise<IngestionReport[]> {
    logger.info('=== STARTING COMPLETE ONE-TIME INGESTION PIPELINE ===');
    const r1 = await this.ingestWebsite();
    const r2 = await this.ingestProjects();
    logger.info('=== COMPLETE ONE-TIME INGESTION FINISHED ===');
    return [r1, r2];
  }

  private async runIngestionPipeline(
    type: KnowledgeSourceType,
    sourceName: string,
    fetchFn: () => Promise<NormalizedKnowledgeDocument[]>
  ): Promise<IngestionReport> {
    const start = Date.now();
    logger.info(`Starting ingestion pipeline for source: ${sourceName} (${type})`);

    const source = await this.repository.getOrCreateSource(sourceName, type);
    const version = await this.repository.createVersion(source.id);

    let docCount = 0;
    let chunkCount = 0;
    let embeddingCount = 0;

    try {
      const documents = await fetchFn();
      logger.info(`Fetched ${documents.length} raw documents for source ${type}`);

      for (const normDoc of documents) {
        const contentHash = this.computeHash(normDoc.content);

        // Insert Document
        const createdDoc = await this.repository.createDocument({
          sourceId: source.id,
          versionId: version.id,
          externalId: normDoc.externalId,
          url: normDoc.url,
          title: normDoc.title,
          content: normDoc.content,
          contentHash,
          documentType: normDoc.documentType,
          metadata: normDoc.metadata
        });
        docCount++;

        // Chunk Document
        const rawChunks = this.chunker.chunkDocument(normDoc.content, {
          sourceUrl: normDoc.url,
          documentTitle: normDoc.title,
          documentType: normDoc.documentType,
          ...normDoc.metadata
        });

        if (!rawChunks.length) continue;

        // Batch Embeddings
        const batchSize = CONFIG.EMBEDDING.MAX_BATCH_SIZE;
        for (let i = 0; i < rawChunks.length; i += batchSize) {
          const chunkBatch = rawChunks.slice(i, i + batchSize);
          const texts = chunkBatch.map(c => c.content);

          const embeddings = await this.embeddingProvider.embedBatch(texts);
          embeddingCount += embeddings.length;

          const chunksToInsert = chunkBatch.map((c, idx) => ({
            documentId: createdDoc.id,
            versionId: version.id,
            chunkIndex: c.chunkIndex,
            content: c.content,
            tokenCount: c.tokenCount,
            embedding: embeddings[idx],
            metadata: c.metadata
          }));

          await this.repository.createChunks(chunksToInsert);
          chunkCount += chunksToInsert.length;
        }
      }

      // Update version status to active
      await this.repository.updateVersionStatus(version.id, 'ready', {
        documentsCount: docCount,
        chunksCount: chunkCount,
        embeddingsCount: embeddingCount
      });

      await this.repository.activateVersion(source.id, version.id);

      const durationMs = Date.now() - start;
      logger.info(`Ingestion pipeline for ${type} finished successfully in ${durationMs}ms`, {
        documents: docCount,
        chunks: chunkCount,
        embeddings: embeddingCount
      });

      return {
        sourceType: type,
        versionNumber: version.versionNumber,
        documentsCreated: docCount,
        chunksCreated: chunkCount,
        embeddingsGenerated: embeddingCount,
        durationMs,
        status: 'SUCCESS'
      };
    } catch (err: any) {
      logger.error(`Ingestion pipeline for ${type} failed`, { error: err.message });
      await this.repository.updateVersionStatus(version.id, 'failed', { error: err.message });
      return {
        sourceType: type,
        versionNumber: version.versionNumber,
        documentsCreated: docCount,
        chunksCreated: chunkCount,
        embeddingsGenerated: embeddingCount,
        durationMs: Date.now() - start,
        status: 'FAILED'
      };
    }
  }

  private computeHash(content: string): string {
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
  }
}
