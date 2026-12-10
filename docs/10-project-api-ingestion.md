# 10 - Project API Ingestion Adapter

## Inspection Findings (`http://110.225.254.164:3007/api/projects`)

The internal project endpoint `http://110.225.254.164:3007/api/projects` was directly inspected from the environment. It serves a JSON API for the **Agency Portfolio Hub** containing **55 projects**.

### 1. Discovered Endpoints
- `GET /api/projects`: Returns full JSON array of 55 project objects.
- `GET /api/projects/:id`: Single project details.
- `GET /api/stats`: Aggregate project counts, categories, countries, tech stacks, and niches.

### 2. Discovered Payload Schema
```json
{
  "id": 16,
  "name": "Strumming Magician",
  "description": "Strumming Magician is a web-based app designed to help guitarists learn their favorite strumming songs faster by generating audio and video based on user-input strumming patterns and chords...",
  "enriched_description": null,
  "category": "Web",
  "tech_stacks": "Frontend - EJS (Embedded JavaScript) + JavaScript + HTML5 + CSS3, Backend - Node.js + Express.js + Nodemailer",
  "url": "https://strummingmagician.com/",
  "android_url": "",
  "image_url": "",
  "country": "USA",
  "niche": "Music, EdTech",
  "status": "active",
  "enriched_at": null,
  "created_at": "2026-05-07 09:18:14",
  "updated_at": "2026-05-07 13:38:30",
  "case_study_url": null,
  "logo_url": null,
  "testimonial": null,
  "testimonial_author": null,
  "images": [...]
}
```

## Zod Validation Schema (`ProjectApiSchema`)

```typescript
import { z } from 'zod';

export const RawProjectItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable().optional(),
  enriched_description: z.string().nullable().optional(),
  category: z.string().default('Other'),
  tech_stacks: z.string().nullable().optional().default(''),
  url: z.string().nullable().optional().default(''),
  android_url: z.string().nullable().optional().default(''),
  image_url: z.string().nullable().optional().default(''),
  country: z.string().nullable().optional().default(''),
  niche: z.string().nullable().optional().default(''),
  status: z.string().default('active'),
  testimonial: z.string().nullable().optional(),
  testimonial_author: z.string().nullable().optional(),
});

export type RawProjectItem = z.infer<typeof RawProjectItemSchema>;
```

## Field Normalization Strategy
The `ProjectDataIngestionAdapter` converts each project JSON item into a rich Markdown document:

```markdown
# Project: Strumming Magician

**Category**: Web
**Industry / Niche**: Music, EdTech
**Country**: USA
**Tech Stack**: Frontend - EJS (Embedded JavaScript) + JavaScript + HTML5 + CSS3, Backend - Node.js + Express.js + Nodemailer
**Website URL**: https://strummingmagician.com/

## Description
Strumming Magician is a web-based app designed to help guitarists learn their favorite strumming songs faster by generating audio and video based on user-input strumming patterns and chords.

## Client Testimonial
> "Great product and team to work with!" — Client
```

This ensures both structured project fields (tech stack, niche, category, country) and narrative descriptions are optimally indexed for semantic vector queries.
