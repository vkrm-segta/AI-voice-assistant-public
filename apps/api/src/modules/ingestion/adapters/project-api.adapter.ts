import { NormalizedKnowledgeDocument, DocumentType } from '@keymouse/types';
import { ProjectApiResponseSchema, RawProjectItem } from '@keymouse/validation';
import { CONFIG } from '@keymouse/config';
import { logger } from '../../../infrastructure/logging/logger.js';
import { ExternalApiError } from '../../../shared/errors/app-error.js';

export class ProjectDataIngestionAdapter {
  private apiUrl: string;

  constructor(apiUrl = CONFIG.PROJECT_API_URL) {
    this.apiUrl = apiUrl.replace(/\/$/, '');
  }

  /**
   * Determine the exact projects JSON API endpoint URL
   */
  private resolveEndpoints(): string[] {
    const base = this.apiUrl;
    const candidates: string[] = [];

    if (base.endsWith('/api/projects') || base.endsWith('/projects')) {
      candidates.push(base);
    } else if (base.endsWith('/api')) {
      candidates.push(`${base}/projects`);
    } else {
      candidates.push(`${base}/api/projects`);
      candidates.push(`${base}/projects`);
    }

    return [...new Set(candidates)];
  }

  /**
   * Fetch with timeout and exponential backoff retry mechanism
   */
  private async fetchWithRetry(url: string, maxRetries = 3, timeoutMs = 15000): Promise<Response> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        logger.info(`Fetching project data from ${url} (attempt ${attempt}/${maxRetries})...`);
        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            'Accept': 'application/json, text/plain, */*',
            'User-Agent': 'KeyMouse-AI-Knowledge-Scraper/1.0'
          }
        });

        clearTimeout(timeoutId);

        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json') || contentType.includes('text/plain')) {
            return res;
          }
          // If HTML returned (e.g. SPA fallback), don't retry same URL
          throw new Error(`Expected JSON response but received ${contentType}`);
        }

        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      } catch (err: any) {
        clearTimeout(timeoutId);
        lastError = err;
        logger.warn(`Project API fetch attempt ${attempt} failed: ${err.message}`);

        if (attempt < maxRetries) {
          const backoff = Math.pow(2, attempt) * 1000;
          logger.info(`Retrying in ${backoff}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoff));
        }
      }
    }

    throw lastError || new Error(`Failed to fetch ${url} after ${maxRetries} attempts`);
  }

  public async fetchDocuments(): Promise<NormalizedKnowledgeDocument[]> {
    const endpoints = this.resolveEndpoints();
    let json: any = null;
    let successfulEndpoint = '';

    for (const endpoint of endpoints) {
      try {
        const res = await this.fetchWithRetry(endpoint, 3, 15000);
        json = await res.json();
        successfulEndpoint = endpoint;
        break;
      } catch (err: any) {
        logger.warn(`Endpoint candidate ${endpoint} failed: ${err.message}`);
      }
    }

    if (!json) {
      throw new ExternalApiError(`Could not fetch valid project JSON data from any candidate endpoints: ${endpoints.join(', ')}`);
    }

    const parseResult = ProjectApiResponseSchema.safeParse(json);
    if (!parseResult.success) {
      logger.error('Zod schema validation failed for Project API response', { errors: parseResult.error.format() });
      throw new ExternalApiError('Project API response did not match expected Zod schema');
    }

    const projects = parseResult.data;
    logger.info(`Successfully fetched and validated ${projects.length} project records from ${successfulEndpoint}`);

    return projects.map(proj => this.normalizeProjectToDocument(proj));
  }

  private cleanText(str?: string | null): string {
    if (!str) return '';
    return str
      .replace(/<[^>]*>/g, '') // Strip HTML tags
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private normalizeProjectToDocument(project: RawProjectItem): NormalizedKnowledgeDocument {
    const name = this.cleanText(project.name) || `Project ${project.id}`;
    const title = `Project Portfolio: ${name}`;
    const url = project.url || (project.case_study_url ? project.case_study_url : undefined);

    const markdownLines: string[] = [
      `# Project: ${name}`,
      ``,
      `**Category**: ${this.cleanText(project.category) || 'Software Development'}`,
      `**Industry / Niche**: ${this.cleanText(project.niche) || 'N/A'}`,
      `**Client Country / Market**: ${this.cleanText(project.country) || 'International'}`,
      `**Technologies & Tech Stack**: ${this.cleanText(project.tech_stacks) || 'N/A'}`,
    ];

    if (project.url) {
      markdownLines.push(`**Live Production URL**: ${project.url}`);
    }
    if (project.android_url) {
      markdownLines.push(`**Mobile App (Android)**: ${project.android_url}`);
    }
    if (project.case_study_url) {
      markdownLines.push(`**Case Study Link**: ${project.case_study_url}`);
    }

    const description = this.cleanText(project.description);
    if (description) {
      markdownLines.push(``, `## Overview & Project Scope`, description);
    }

    const enriched = this.cleanText(project.enriched_description);
    if (enriched) {
      markdownLines.push(``, `## Detailed Architecture & System Capabilities`, enriched);
    }

    const testimonial = this.cleanText(project.testimonial);
    if (testimonial) {
      const author = project.testimonial_author ? ` — ${this.cleanText(project.testimonial_author)}` : '';
      markdownLines.push(``, `## Client Feedback & Testimonial`, `> "${testimonial}"${author}`);
    }

    return {
      externalId: `project_api_${project.id}`,
      source: 'project_api',
      title,
      content: markdownLines.join('\n'),
      url,
      documentType: 'project' as DocumentType,
      metadata: {
        projectId: project.id,
        name,
        category: project.category,
        tech_stacks: project.tech_stacks,
        country: project.country,
        niche: project.niche,
        status: project.status,
      }
    };
  }
}
