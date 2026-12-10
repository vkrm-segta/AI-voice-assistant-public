import { PDFParse } from 'pdf-parse';
import { NormalizedKnowledgeDocument, DocumentType } from '@keymouse/types';
import { logger } from '../../../infrastructure/logging/logger.js';
import { ValidationError } from '../../../shared/errors/app-error.js';

export class UploadIngestionAdapter {
  public async processUploadedFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string
  ): Promise<NormalizedKnowledgeDocument> {
    logger.info(`Processing uploaded file: ${originalName} (${mimeType}, ${fileBuffer.length} bytes)`);

    let extractedText = '';

    if (mimeType === 'application/pdf' || originalName.toLowerCase().endsWith('.pdf')) {
      try {
        const uint8Array = new Uint8Array(fileBuffer);
        const parser = new PDFParse(uint8Array);
        const pdfTextResult = await parser.getText();
        extractedText = typeof pdfTextResult === 'string' ? pdfTextResult : (pdfTextResult?.text || String(pdfTextResult));
      } catch (err: any) {
        logger.error(`PDF text extraction failed for ${originalName}`, { error: err.message });
        throw new ValidationError(`Could not read PDF file: ${err.message}`);
      }
    } else if (
      mimeType.startsWith('text/') ||
      originalName.endsWith('.txt') ||
      originalName.endsWith('.md') ||
      originalName.endsWith('.csv') ||
      originalName.endsWith('.json')
    ) {
      extractedText = fileBuffer.toString('utf-8');
    } else {
      extractedText = fileBuffer.toString('utf-8').replace(/[^\x20-\x7E\n\r\t]/g, ' ');
    }

    const cleanedContent = this.cleanExtractedText(extractedText);
    if (!cleanedContent || cleanedContent.length < 10) {
      throw new ValidationError(`The uploaded file "${originalName}" does not contain readable text.`);
    }

    const title = this.formatDocumentTitle(originalName);
    const docType = this.classifyDocumentType(originalName, cleanedContent);

    return {
      externalId: `upload:${originalName}`,
      source: 'manual',
      title,
      content: cleanedContent,
      url: `/uploads/${originalName}`,
      documentType: docType,
      metadata: {
        originalName,
        mimeType,
        fileSizeBytes: fileBuffer.length,
        uploadedAt: new Date().toISOString(),
      }
    };
  }

  private cleanExtractedText(rawText: string): string {
    return rawText
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private formatDocumentTitle(filename: string): string {
    const baseName = filename.replace(/\.[^/.]+$/, '');
    const formatted = baseName
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
    return `Document: ${formatted}`;
  }

  private classifyDocumentType(filename: string, content: string): DocumentType {
    const lower = (filename + ' ' + content.slice(0, 500)).toLowerCase();
    if (lower.includes('case study') || lower.includes('case_study')) return 'case_study';
    if (lower.includes('service') || lower.includes('capability')) return 'service';
    if (lower.includes('project') || lower.includes('portfolio')) return 'project';
    if (lower.includes('privacy')) return 'privacy';
    if (lower.includes('terms')) return 'terms';
    if (lower.includes('about') || lower.includes('founder') || lower.includes('ceo')) return 'about';
    return 'other';
  }
}
