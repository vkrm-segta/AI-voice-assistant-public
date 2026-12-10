import { DocumentChunk } from '@keymouse/types';
import { CONFIG } from '@keymouse/config';

export class SemanticChunker {
  private maxChunkSize: number;
  private overlapSize: number;

  constructor(maxChunkSize = CONFIG.CHUNK.MAX_SIZE, overlapSize = CONFIG.CHUNK.OVERLAP) {
    this.maxChunkSize = maxChunkSize;
    this.overlapSize = overlapSize;
  }

  /**
   * Chunks a document based on section headings, paragraphs, and token limits.
   */
  public chunkDocument(text: string, baseMetadata: Record<string, unknown> = {}): DocumentChunk[] {
    if (!text || !text.trim()) return [];

    // Split text into semantic blocks (paragraphs or markdown sections)
    const blocks = text.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    const chunks: DocumentChunk[] = [];

    let currentChunkText = '';
    let chunkIndex = 0;

    for (const block of blocks) {
      const estimatedBlockTokens = this.estimateTokens(block);

      // If single block exceeds max chunk size, split by lines or sentences
      if (estimatedBlockTokens > this.maxChunkSize) {
        if (currentChunkText.trim()) {
          chunks.push({
            chunkIndex: chunkIndex++,
            content: currentChunkText.trim(),
            tokenCount: this.estimateTokens(currentChunkText),
            metadata: { ...baseMetadata }
          });
          currentChunkText = '';
        }

        const subChunks = this.splitLargeBlock(block, baseMetadata, chunkIndex);
        subChunks.forEach(sc => {
          chunks.push(sc);
          chunkIndex++;
        });
        continue;
      }

      const combinedTokens = this.estimateTokens(currentChunkText + '\n\n' + block);
      if (combinedTokens > this.maxChunkSize) {
        chunks.push({
          chunkIndex: chunkIndex++,
          content: currentChunkText.trim(),
          tokenCount: this.estimateTokens(currentChunkText),
          metadata: { ...baseMetadata }
        });

        // Retain overlap text from current chunk end
        const overlapText = this.extractOverlap(currentChunkText);
        currentChunkText = overlapText ? `${overlapText}\n\n${block}` : block;
      } else {
        currentChunkText = currentChunkText ? `${currentChunkText}\n\n${block}` : block;
      }
    }

    if (currentChunkText.trim()) {
      chunks.push({
        chunkIndex: chunkIndex++,
        content: currentChunkText.trim(),
        tokenCount: this.estimateTokens(currentChunkText),
        metadata: { ...baseMetadata }
      });
    }

    return chunks;
  }

  private splitLargeBlock(block: string, baseMetadata: Record<string, unknown>, startIndex: number): DocumentChunk[] {
    const sentences = block.match(/[^.!?]+[.!?]+/g) || [block];
    const subChunks: DocumentChunk[] = [];
    let current = '';
    let idx = startIndex;

    for (const sentence of sentences) {
      if (this.estimateTokens(current + ' ' + sentence) > this.maxChunkSize) {
        if (current.trim()) {
          subChunks.push({
            chunkIndex: idx++,
            content: current.trim(),
            tokenCount: this.estimateTokens(current),
            metadata: { ...baseMetadata }
          });
        }
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }

    if (current.trim()) {
      subChunks.push({
        chunkIndex: idx++,
        content: current.trim(),
        tokenCount: this.estimateTokens(current),
        metadata: { ...baseMetadata }
      });
    }

    return subChunks;
  }

  private extractOverlap(text: string): string {
    const words = text.split(/\s+/);
    if (words.length <= this.overlapSize) return text;
    return words.slice(words.length - this.overlapSize).join(' ');
  }

  private estimateTokens(text: string): number {
    // Standard rule-of-thumb: ~1.3 tokens per word or ~4 chars per token
    return Math.ceil(text.length / 4);
  }
}
