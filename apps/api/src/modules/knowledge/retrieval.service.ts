import { LRUCache } from 'lru-cache';
import { KnowledgeRepository } from './knowledge.repository.js';
import { EmbeddingProvider } from '../../infrastructure/embedding/embedding.interface.js';
import { OpenAIEmbeddingProvider } from '../../infrastructure/embedding/openai.embedding.js';
import { SearchOptions, RetrievedChunk, ToolSearchResponse } from '@keymouse/types';
import { CONFIG } from '@keymouse/config';
import { logger } from '../../infrastructure/logging/logger.js';

export class RetrievalService {
  private repository: KnowledgeRepository;
  private embeddingProvider: EmbeddingProvider;
  private cache: LRUCache<string, ToolSearchResponse>;

  constructor(repository?: KnowledgeRepository, embeddingProvider?: EmbeddingProvider) {
    this.repository = repository || new KnowledgeRepository();
    this.embeddingProvider = embeddingProvider || new OpenAIEmbeddingProvider();
    this.cache = new LRUCache<string, ToolSearchResponse>({
      max: 500,
      ttl: 1000 * 60 * 15 // 15 minutes TTL
    });
  }

  public async searchKnowledge(options: SearchOptions): Promise<RetrievedChunk[]> {
    const topK = options.topK || CONFIG.RETRIEVAL.DEFAULT_TOP_K;

    // Generate query embedding first
    const queryVector = await this.embeddingProvider.embed(options.query);

    let minScore = options.minScore !== undefined ? options.minScore : CONFIG.RETRIEVAL.MIN_SCORE_THRESHOLD;
    // If running in fallback vector mode, cap minScore threshold at 0.12 for sparse TF vector matching
    const isFallbackMode = (this.embeddingProvider as any).isFallbackMode 
      ? (this.embeddingProvider as any).isFallbackMode() 
      : (!process.env.EMBEDDING_API_KEY || process.env.EMBEDDING_API_KEY === 'your_openai_api_key_here');
    if (isFallbackMode) {
      minScore = Math.min(minScore, 0.12);
    }

    // Get active version IDs for vector filtering
    let versionIds: string[] = [];
    if (options.versionId) {
      versionIds = [options.versionId];
    } else {
      versionIds = await this.repository.getAllActiveVersionIds();
    }

    if (!versionIds.length) {
      logger.warn('No active knowledge version found for vector search');
      return [];
    }

    // Search pgvector database
    const results = await this.repository.searchChunksVector(
      queryVector,
      versionIds,
      topK,
      minScore
    );

    return results;
  }

  public async searchForTool(
    query: string,
    topK = 2,
    minScore?: number,
    sessionId?: string,
    language = 'en',
    locale = 'en-US'
  ): Promise<ToolSearchResponse> {
    const start = Date.now();
    const cacheKey = `${language}:${locale}:${query.trim().toLowerCase()}:${topK}:${minScore || ''}`;

    const cached = this.cache.get(cacheKey);
    if (cached) {
      const duration = Date.now() - start;
      logger.info('Knowledge tool search returned cached result', { query, language, duration });
      return cached;
    }

    // Default topK to 2 to minimize credit consumption
    const effectiveTopK = Math.min(topK, 2);
    const effectiveMinScore = minScore !== undefined ? minScore : 0.35;
    const chunks = await this.searchKnowledge({ query, topK: effectiveTopK, minScore: effectiveMinScore });
    const duration = Date.now() - start;

    if (!chunks.length) {
      logger.info('Knowledge tool search yielded zero results - logging knowledge gap', { query, duration });
      await this.repository.logKnowledgeGap(query, 0, sessionId);
      const emptyResult: ToolSearchResponse = {
        found: false,
        resultCount: 0,
        context: 'No specific info in KeyMouse IT database.',
        sources: []
      };
      this.cache.set(cacheKey, emptyResult);
      return emptyResult;
    }

    const topScore = chunks[0].score;
    logger.info('Knowledge tool search succeeded', { query, count: chunks.length, topScore, duration });

    // Build compact context string for ElevenLabs Agent to save tokens/credits
    const contextLines: string[] = [];
    const sourcesMap = new Map<string, any>();

    chunks.forEach((chunk, idx) => {
      const sourceTitle = chunk.title || 'KeyMouse IT Document';
      // Truncate chunk text to max 250 chars to save ElevenLabs credit/token overhead
      let cleanContent = chunk.content.replace(/\s+/g, ' ').trim();
      if (cleanContent.length > 250) {
        cleanContent = cleanContent.slice(0, 250) + '...';
      }

      contextLines.push(`[Ref ${idx + 1}: ${sourceTitle}]\n${cleanContent}`);

      if (!sourcesMap.has(sourceTitle)) {
        sourcesMap.set(sourceTitle, {
          title: sourceTitle,
          url: chunk.sourceUrl || undefined,
          documentType: chunk.documentType,
        });
      }
    });

    let context = contextLines.join('\n\n');
    // Hard limit context to 600 characters max
    if (context.length > 600) {
      context = context.slice(0, 600) + '...';
    }

    const result: ToolSearchResponse = {
      found: true,
      resultCount: chunks.length,
      context,
      sources: Array.from(sourcesMap.values())
    };

    this.cache.set(cacheKey, result);
    return result;
  }
}
