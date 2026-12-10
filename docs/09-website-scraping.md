# 09 - Website Ingestion & Scraping Architecture

## One-Time Website Scraping Design

The website crawler fetches content from [https://keymouseit.com/](https://keymouseit.com/). It operates strictly as a one-time ingestion tool.

> **CRITICAL ARCHITECTURAL REQUIREMENT**: This is a controlled one-time ingestion process, NOT continuous site crawling or runtime fetching.

## Scraped Target Map (Discovered via Sitemap)

Based on actual discovery of `https://keymouseit.com/sitemap.xml`:
1. `https://keymouseit.com/` - Main landing, core AI operational system pitch, methodology.
2. `https://keymouseit.com/case-studies` - Case studies index.
3. `https://keymouseit.com/case-studies/manufacturing-control-tower` - Manufacturing control tower deep-dive.
4. `https://keymouseit.com/case-studies/decision-intelligence` - Enterprise decision intelligence platform.
5. `https://keymouseit.com/case-studies/inventory-intelligence` - Automated inventory forecasting & planning.
6. `https://keymouseit.com/case-studies/logistics-control-tower` - Fleet & logistics optimization.
7. `https://keymouseit.com/case-studies/predictive-inventory-planning` - AI predictive supply chain planning.
8. `https://keymouseit.com/case-studies/connected-care-operations` - Healthcare operational automation.
9. `https://keymouseit.com/privacy` - KeyMouse IT Privacy Policy.
10. `https://keymouseit.com/terms` - KeyMouse IT Terms of Service.

## Content Extraction & Cleaning Rules

1. **HTML Noise Removal**:
   - Strip `<script>`, `<style>`, `<nav>`, `<footer>`, `<svg>`, cookie banners, and tracking tags.
2. **Semantic Hierarchy Preservation**:
   - Convert `<h1>` - `<h6>` tags into Markdown `#` - `######`.
   - Preserve bullet points (`<ul>`, `<ol>`), tables (`<table>`), and bold emphasis.
3. **URL Normalization**:
   - Strip trailing slashes (`/case-studies/` -> `/case-studies`).
   - Strip tracking parameters (`?utm_source=...`).
   - Enforce domain lock (`keymouseit.com` only).

## Security & SSRF Defense
- Strict host checking: reject any URL where `url.hostname !== 'keymouseit.com'`.
- Disallow fetching IP addresses, private subnets (e.g. `127.0.0.1`, `169.254.169.254`), or protocols other than `http:` and `https:`.
