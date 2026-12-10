import OpenAI from 'openai';
import { EmbeddingProvider } from './embedding.interface.js';
import { CONFIG } from '@keymouse/config';
import { logger } from '../logging/logger.js';
import { EmbeddingError } from '../../shared/errors/app-error.js';

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private openai: OpenAI | null = null;
  private model: string;
  private dimension: number;

  constructor() {
    this.model = CONFIG.EMBEDDING.MODEL;
    this.dimension = CONFIG.EMBEDDING.DIMENSIONS;

    const apiKey = process.env.EMBEDDING_API_KEY || process.env.OPENAI_API_KEY;
    if (apiKey && apiKey !== 'your_openai_api_key_here') {
      this.openai = new OpenAI({ apiKey });
    } else {
      logger.warn('EMBEDDING_API_KEY not configured. Falling back to deterministic vector generation mode.');
    }
  }

  public isFallbackMode(): boolean {
    return this.openai === null;
  }

  public getDimension(): number {
    return this.dimension;
  }

  public getProviderName(): string {
    return 'OpenAI';
  }

  public async embed(text: string): Promise<number[]> {
    const results = await this.embedBatch([text]);
    return results[0];
  }

  public async embedBatch(texts: string[]): Promise<number[][]> {
    if (!texts.length) return [];

    if (!this.openai) {
      // Fallback deterministic vector generator for local development/testing without live keys
      return texts.map(text => this.generateDeterministicVector(text));
    }

    try {
      const response = await this.openai.embeddings.create({
        model: this.model,
        input: texts,
      });

      return response.data.map(item => item.embedding);
    } catch (err: any) {
      logger.warn('OpenAI embedding generation failed/quota exceeded, using fallback vector mode', { error: err.message });
      this.openai = null;
      return texts.map(text => this.generateDeterministicVector(text));
    }
  }

  /**
   * Deterministic Term-Frequency (TF) hashing vector generator.
   * Creates 1536d normalized feature vectors based on word token hashes.
   * Ensures high cosine similarity between query and relevant documents even in dev mode without API keys.
   */
  private generateDeterministicVector(text: string): number[] {
    const vector = new Array(this.dimension).fill(0);
    const stopWords = new Set(['get', 'give', 'find', 'please', 'it', 'who', 'this', 'company', 'you', 'your', 'my', 'does', 'what', 'the', 'is', 'for', 'at', 'can', 'about', 'tell', 'me', 'how', 'an', 'and', 'or', 'in', 'on', 'of', 'to', 'with']);
    const allWords = text.toLowerCase().match(/\b[a-z0-9_]{2,}\b/g) || [];
    const words = allWords.filter(w => !stopWords.has(w));

    if (!words.length) {
      vector[0] = 1.0;
      return vector;
    }

    words.forEach(word => {
      let hash = 5381;
      for (let i = 0; i < word.length; i++) {
        hash = ((hash << 5) + hash) + word.charCodeAt(i);
        hash |= 0;
      }
      const index = Math.abs(hash) % this.dimension;
      vector[index] += 1.0;
    });

    // L2 Normalize
    let normSq = 0;
    for (let i = 0; i < this.dimension; i++) {
      normSq += vector[i] * vector[i];
    }

    const norm = Math.sqrt(normSq) || 1;
    return vector.map(v => v / norm);
  }
}
