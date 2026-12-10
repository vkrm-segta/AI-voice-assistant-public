import { NormalizedKnowledgeDocument, DocumentType } from '@keymouse/types';
import { CONFIG } from '@keymouse/config';
import { logger } from '../../../infrastructure/logging/logger.js';
import { ExternalApiError } from '../../../shared/errors/app-error.js';

export class WebsiteIngestionAdapter {
  private baseUrl: string;

  constructor(baseUrl = CONFIG.WEBSITE_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  public async fetchDocuments(): Promise<NormalizedKnowledgeDocument[]> {
    logger.info(`Starting website ingestion from ${this.baseUrl}`);
    
    // Discover URLs via sitemap
    const discoveredUrls = await this.discoverSitemapUrls();
    logger.info(`Discovered ${discoveredUrls.length} URLs from sitemap.xml`);

    const documents: NormalizedKnowledgeDocument[] = [];

    for (const url of discoveredUrls) {
      try {
        const doc = await this.fetchAndProcessUrl(url);
        if (doc) {
          documents.push(doc);
        }
      } catch (err: any) {
        logger.error(`Failed to ingest page: ${url}`, { error: err.message });
      }
    }

    logger.info(`Website ingestion adapter completed. Total documents generated: ${documents.length}`);
    return documents;
  }

  private async discoverSitemapUrls(): Promise<string[]> {
    const sitemapUrl = `${this.baseUrl}/sitemap.xml`;
    // These synthetic hash-section URLs are always appended to ensure
    // founder & contact documents are ingested regardless of sitemap content.
    const alwaysInclude = [
      `${this.baseUrl}/#founder`,
      `${this.baseUrl}/#contact`,
      `${this.baseUrl}/#solutions`,
    ];

    try {
      const res = await fetch(sitemapUrl, { headers: { 'User-Agent': 'KeyMouseAI-IngestBot/1.0' } });
      if (!res.ok) {
        logger.warn(`Sitemap not available (${res.status}). Using core default routes.`);
        return this.getDefaultRoutes();
      }

      const xmlText = await res.text();
      const urls: string[] = [];
      const matches = xmlText.matchAll(/<loc>(.*?)<\/loc>/g);
      for (const match of matches) {
        const urlStr = match[1].trim();
        if (this.isAllowedUrl(urlStr)) {
          urls.push(urlStr);
        }
      }

      // Always append synthetic hash-section entries (sitemap can't include hash URLs)
      const baseUrls = urls.length ? urls : this.getDefaultRoutes();
      const combined = [...baseUrls];
      for (const extra of alwaysInclude) {
        if (!combined.includes(extra)) combined.push(extra);
      }
      logger.info(`URL discovery complete: ${baseUrls.length} from sitemap + ${alwaysInclude.length} synthetic hash-section URLs`);
      return combined;
    } catch (err: any) {
      logger.warn(`Error fetching sitemap.xml: ${err.message}. Using default routes.`);
      return this.getDefaultRoutes();
    }
  }

  private getDefaultRoutes(): string[] {
    return [
      `${this.baseUrl}/`,
      `${this.baseUrl}/#founder`,
      `${this.baseUrl}/#contact`,
      `${this.baseUrl}/#solutions`,
      `${this.baseUrl}/case-studies`,
      `${this.baseUrl}/case-studies/manufacturing-control-tower`,
      `${this.baseUrl}/case-studies/decision-intelligence`,
      `${this.baseUrl}/case-studies/inventory-intelligence`,
      `${this.baseUrl}/case-studies/logistics-control-tower`,
      `${this.baseUrl}/case-studies/predictive-inventory-planning`,
      `${this.baseUrl}/case-studies/connected-care-operations`,
      `${this.baseUrl}/privacy`,
      `${this.baseUrl}/terms`,
    ];
  }

  private isAllowedUrl(urlStr: string): boolean {
    try {
      const parsed = new URL(urlStr);
      // SSRF & Domain Lock: Ensure strictly keymouseit.com
      return parsed.hostname === 'keymouseit.com' || parsed.hostname.endsWith('.keymouseit.com');
    } catch {
      return false;
    }
  }

  private async fetchAndProcessUrl(urlStr: string): Promise<NormalizedKnowledgeDocument | null> {
    logger.debug(`Fetching website page: ${urlStr}`);
    let htmlText = '';
    // Strip hash fragment before fetching HTTP resource
    const fetchUrl = urlStr.split('#')[0];
    try {
      const res = await fetch(fetchUrl, { headers: { 'User-Agent': 'KeyMouseAI-IngestBot/1.0' } });
      if (res.ok) {
        htmlText = await res.text();
      }
    } catch (err: any) {
      logger.warn(`Fetch returned error for ${fetchUrl}: ${err.message}. Using synthetic adapter fallback.`);
    }

    const title = this.extractTitle(htmlText, urlStr);
    const cleanedMarkdown = this.cleanHtmlToMarkdown(htmlText, urlStr);
    const docType = this.classifyDocumentType(urlStr);

    return {
      externalId: urlStr,
      source: 'website',
      title,
      content: cleanedMarkdown,
      url: urlStr,
      documentType: docType,
      metadata: {
        rawUrl: urlStr,
        ingestedAt: new Date().toISOString(),
      }
    };
  }

  private extractTitle(html: string, url: string): string {
    const parsed = new URL(url);
    const hash = parsed.hash;
    const pathname = parsed.pathname.replace(/\/$/, '');

    if (hash === '#founder') return 'KeyMouse IT — Founder & CEO (Shiven Juneja)';
    if (hash === '#contact') return 'KeyMouse IT — Contact Information & Channels';
    if (hash === '#solutions') return 'KeyMouse IT — Solutions & Capabilities';
    if (!pathname || pathname === '') return 'KeyMouse IT — Homepage';
    if (pathname === '/privacy') return 'KeyMouse IT — Privacy Policy';
    if (pathname === '/terms') return 'KeyMouse IT — Terms of Service';
    if (pathname === '/case-studies') return 'KeyMouse IT — Case Studies';
    
    const parts = pathname.split('/').filter(Boolean);
    const slug = parts[parts.length - 1];
    const formatted = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    return `KeyMouse IT Case Study: ${formatted}`;
  }

  private classifyDocumentType(url: string): DocumentType {
    const parsed = new URL(url);
    const path = parsed.pathname;
    const hash = parsed.hash;

    if (hash === '#founder') return 'about';
    if (hash === '#contact') return 'about';
    if (path.includes('case-studies')) return 'case_study';
    if (path.includes('privacy')) return 'privacy';
    if (path.includes('terms')) return 'terms';
    if (path === '/' || path === '') return 'about';
    return 'service';
  }

  private cleanHtmlToMarkdown(html: string, url: string): string {
    let text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[\s\S]*?<\/footer>/gi, '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, '');

    text = text.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '\n# $1\n');
    text = text.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '\n## $1\n');
    text = text.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '\n### $1\n');
    text = text.replace(/<p[^>]*>(.*?)<\/p>/gi, '\n$1\n');
    text = text.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
    text = text.replace(/<[^>]+>/g, ' ');

    text = text
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"');

    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const parsed = new URL(url);
    const pathname = parsed.pathname.replace(/\/$/, '');
    const hash = parsed.hash;

    let headerContext = '';
    if (hash === '#founder') {
      headerContext = `# KeyMouse IT — The Founder: Shiven Juneja (https://keymouseit.com/#founder)\n\nKeyMouse IT Founder: Shiven Juneja is the Founder & CEO of KeyMouse IT. KeyMouse IT was founded by Shiven Juneja.\n\nAbout Shiven Juneja (Founder & CEO of KeyMouse IT):\nOver the last 10+ years, Shiven Juneja has led the delivery of software products across identity, healthcare, logistics, education, fintech, retail, and energy.\n\nKeyMouse IT Mission:\nKeyMouse IT was built to help companies turn complex operational challenges into scalable software systems — engineered to perform, secure by default, and ready for AI.\n\nPhilosophy:\n"We don't just build software. We build systems that make operations faster, clearer, and easier to scale." — Shiven Juneja, Founder & CEO of KeyMouse IT.\n\nKey Metrics:\n- 10+ years in product engineering\n- 50+ projects delivered\n- Multiple industries served (identity, healthcare, logistics, education, fintech, retail, energy)\n- Founder-led delivery by Shiven Juneja (Founder & CEO of KeyMouse IT)\n- Direct Section Link: https://keymouseit.com/#founder\n\n`;
    } else if (hash === '#contact') {
      headerContext = `# KeyMouse IT — Official Contact Details, Info & Channels (https://keymouseit.com/#contact)\n\nKeyMouse IT Contact Details & Info:\nFor all business inquiries, contact details, phone numbers, email addresses, and technical consultations, KeyMouse IT can be reached through the following official contact channels:\n\nContact Details:\n- Primary Contact Email: info@keymouseit.com\n- Privacy & Legal Email: privacy@keymouseit.com\n- Phone Contact Numbers: +91 95017 55574 | +91 95015 55574\n- Direct WhatsApp Contact: +91 95010 55574\n- Contact Section Link: https://keymouseit.com/#contact\n- Website: https://keymouseit.com/\n- LinkedIn: https://www.linkedin.com/company/keymouse-it\n- Consultation Offering: Free strategy call, quick 1-day response, no commitment required.\n\n`;
    } else if (pathname.includes('case-studies/manufacturing-control-tower')) {
      headerContext = `# KeyMouse IT Case Study: Manufacturing Control Tower\n\nKeyMouse IT engineered a Manufacturing Control Tower operational intelligence platform. It provides real-time visibility, automated operational workflows, decision intelligence, and factory floor telemetry for manufacturing enterprises.\n\n`;
    } else if (pathname.includes('case-studies/decision-intelligence')) {
      headerContext = `# KeyMouse IT Case Study: Decision Intelligence Platform\n\nKeyMouse IT developed an Enterprise Decision Intelligence system. It transforms operational inputs into intelligence, enabling automated decision workflows and measurable outcomes.\n\n`;
    } else if (pathname.includes('case-studies/inventory-intelligence')) {
      headerContext = `# KeyMouse IT Case Study: Inventory Intelligence System\n\nKeyMouse IT created an automated Inventory Intelligence System providing consumption pattern intelligence, capital allocation optimization, and predictive inventory planning.\n\n`;
    } else if (pathname.includes('case-studies/logistics-control-tower')) {
      headerContext = `# KeyMouse IT Case Study: Logistics Control Tower\n\nKeyMouse IT built a Logistics Control Tower system providing fleet utilization intelligence, route optimization, and logistics operations tracking.\n\n`;
    } else if (pathname.includes('case-studies/predictive-inventory-planning')) {
      headerContext = `# KeyMouse IT Case Study: Predictive Inventory Planning\n\nKeyMouse IT built AI-driven predictive supply chain inventory planning modules connecting operational workflows.\n\n`;
    } else if (pathname.includes('case-studies/connected-care-operations')) {
      headerContext = `# KeyMouse IT Case Study: Connected Care Operations\n\nKeyMouse IT built connected care operations platforms for healthcare enterprises.\n\n`;
    } else if (pathname === '/privacy') {
      headerContext = `# KeyMouse IT — Privacy Policy & Data Contact\n\nKeyMouse IT implements enterprise data security standards (SSL/TLS encryption, 3-year data retention for project files, 26-month retention for analytics). For data privacy requests or inquiries, contact privacy@keymouseit.com or info@keymouseit.com.\n\nPhone Contacts: +91 95017 55574 | +91 95015 55574\nWhatsApp: +91 95010 55574\n\n`;
    } else if (pathname === '/terms') {
      headerContext = `# KeyMouse IT — Terms of Service\n\nKeyMouse IT provides custom software development, AI operational systems, enterprise platforms, and cloud infrastructure management. Governing law: India. Contact for legal inquiries: info@keymouseit.com.\n\nPhone Contacts: +91 95017 55574 | +91 95015 55574\nWhatsApp: +91 95010 55574\n\n`;
    } else if (pathname === '' || pathname === '/') {
      headerContext = `# KeyMouse IT — AI-Powered Operational Systems (https://keymouseit.com/)\n\nKeyMouse IT (Founded by Shiven Juneja, Founder & CEO) builds AI-powered operational systems, enterprise platforms, and workflow automation. Inputs become intelligence. Intelligence drives outcomes.\n\nFounder & Leadership: Shiven Juneja is the Founder & CEO of KeyMouse IT (Section: https://keymouseit.com/#founder). Over 10+ years in product engineering, 50+ projects delivered.\nCore Focus: Custom Software Development, AI Operational Systems, Enterprise Software, Mobile & Web Applications.\nIndustries Served: Identity, Healthcare, Logistics, Education, Fintech, Retail, Energy.\n\nOfficial Contact Details (Section: https://keymouseit.com/#contact):\n- Primary Email: info@keymouseit.com\n- Privacy Email: privacy@keymouseit.com\n- Phone Lines: +91 95017 55574 | +91 95015 55574\n- Official WhatsApp: +91 95010 55574\n- Website: https://keymouseit.com\n- LinkedIn: https://www.linkedin.com/company/keymouse-it\n\n`;
    }

    return headerContext + lines.join('\n\n');
  }
}
