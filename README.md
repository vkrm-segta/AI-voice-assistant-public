# AI Voice Knowledge System

> **AI-Powered Systems. Real Business Impact.**  
> A production-oriented AI Voice Assistant and Retrieval-Augmented Generation (RAG) platform built with Next.js, Node.js, Express, PostgreSQL + pgvector, and ElevenLabs Conversational AI.

---

## 🌟 Overview

The **AI Voice Knowledge System** allows visitors, clients, and partners to engage in natural voice conversations with AI assistant. The system answers detailed questions about services, capabilities, case studies, technologies, and complete portfolio of 55+ projects.

### Core Architectural Principle
- **Owned Source of Truth**: company knowledge is scraped/imported **ONE TIME** out-of-band and persisted in our own PostgreSQL + pgvector database.
- **ElevenLabs Integration**: ElevenLabs handles voice STT/TTS and agent orchestration, querying our database via custom tool call (`search_company_knowledge`).
- **Strict Grounding**: The AI assistant strictly answers from retrieved database chunks. If information is missing, it explicitly states it does not have enough information and offers email contact.

---

## 📁 Repository Structure

```text
ai-voice-assistant/
├── apps/
│   ├── web/                  # Next.js 14 Voice UI Application (App Router)
│   └── api/                  # Express Backend Service & RAG Engine
├── packages/
│   ├── types/                # Shared TypeScript Interface Definitions
│   ├── validation/           # Shared Zod Validation Schemas
│   └── config/               # Shared Application Configuration Constants
├── scripts/
│   ├── ingest-website.ts     # One-time website crawler script
│   ├── ingest-projects.ts    # One-time project API adapter script
│   └── ingest-all.ts         # Full ingestion orchestrator script
├── docs/                     # 25+ Comprehensive Architectural & Design Documents
│   ├── 01-project-overview.md
│   ├── ...
│   ├── evaluation-dataset.md # 30 Golden Dataset Questions
│   └── adr/                  # Architectural Decision Records (ADR 001 - 006)
├── docker-compose.yml        # Infrastructure (PostgreSQL 16 + pgvector)
├── .env.example              # Environment Variable Template
├── pnpm-workspace.yaml       # pnpm Workspace Configuration
└── README.md                 # Root System Documentation
```

---

## 🚀 Quick Start & Setup

### 1. Prerequisites
- **Node.js**: `>= 20.0.0`
- **pnpm**: `>= 9.0.0`
- **Docker**: Docker & Docker Compose

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Launch Database Infrastructure
Start PostgreSQL with `pgvector` enabled:
```bash
docker compose up -d
```

### 4. Database Migrations
Run schema creation and vector index migrations:
```bash
pnpm db:migrate
```

### 5. Knowledge Base Ingestion (One-Time Execution)
Run one-time website and project data ingestion:
```bash
# Ingest website only
pnpm ingest:website

# Ingest internal project API only
pnpm ingest:projects

# Ingest all sources and activate new knowledge version
pnpm ingest:all
```

### 6. Start Development Servers
Start both Next.js UI (`http://localhost:3000`) and Express API (`http://localhost:4000`):
```bash
pnpm dev
```

---

## 📚 Documentation Index

For complete system design, technical specifications, and security policies, view the `/docs` directory:

- [01 - Project Overview](file:///Users/vikramsingh/Developer/ai-voice-model/docs/01-project-overview.md)
- [02 - Requirements Specification](file:///Users/vikramsingh/Developer/ai-voice-model/docs/02-requirements.md)
- [03 - System Architecture](file:///Users/vikramsingh/Developer/ai-voice-model/docs/03-architecture.md)
- [04 - System Design](file:///Users/vikramsingh/Developer/ai-voice-model/docs/04-system-design.md)
- [05 - Low-Level Design](file:///Users/vikramsingh/Developer/ai-voice-model/docs/05-low-level-design.md)
- [06 - Data Model](file:///Users/vikramsingh/Developer/ai-voice-model/docs/06-data-model.md)
- [07 - Database Schema & Migrations](file:///Users/vikramsingh/Developer/ai-voice-model/docs/07-database-schema.md)
- [08 - Knowledge Ingestion Pipeline](file:///Users/vikramsingh/Developer/ai-voice-model/docs/08-knowledge-ingestion.md)
- [09 - Website Ingestion Architecture](file:///Users/vikramsingh/Developer/ai-voice-model/docs/09-website-scraping.md)
- [10 - Project API Ingestion Adapter](file:///Users/vikramsingh/Developer/ai-voice-model/docs/10-project-api-ingestion.md)
- [11 - RAG & Vector Retrieval Pipeline](file:///Users/vikramsingh/Developer/ai-voice-model/docs/11-rag-retrieval.md)
- [12 - Vector Embeddings Architecture](file:///Users/vikramsingh/Developer/ai-voice-model/docs/12-embeddings.md)
- [13 - ElevenLabs Conversational AI Integration](file:///Users/vikramsingh/Developer/ai-voice-model/docs/13-elevenlabs-integration.md)
- [14 - Next.js Voice Assistant Frontend](file:///Users/vikramsingh/Developer/ai-voice-model/docs/14-nextjs-frontend.md)
- [15 - Backend API Specification](file:///Users/vikramsingh/Developer/ai-voice-model/docs/15-backend-api.md)
- [16 - Security Architecture & Defense](file:///Users/vikramsingh/Developer/ai-voice-model/docs/16-security.md)
- [17 - Error Handling Strategy](file:///Users/vikramsingh/Developer/ai-voice-model/docs/17-error-handling.md)
- [18 - Observability & Knowledge Gap Logging](file:///Users/vikramsingh/Developer/ai-voice-model/docs/18-observability.md)
- [19 - Testing Strategy](file:///Users/vikramsingh/Developer/ai-voice-model/docs/19-testing.md)
- [20 - AI Evaluation & Golden Dataset](file:///Users/vikramsingh/Developer/ai-voice-model/docs/20-ai-evaluation.md)
- [21 - Production Deployment Architecture](file:///Users/vikramsingh/Developer/ai-voice-model/docs/21-deployment.md)
- [22 - Environment Variables Reference](file:///Users/vikramsingh/Developer/ai-voice-model/docs/22-environment-variables.md)
- [23 - Development Workflow Guide](file:///Users/vikramsingh/Developer/ai-voice-model/docs/23-development-workflow.md)
- [24 - Architectural Decisions & Tradeoffs](file:///Users/vikramsingh/Developer/ai-voice-model/docs/24-decisions-and-tradeoffs.md)
- [25 - Future Improvements Roadmap](file:///Users/vikramsingh/Developer/ai-voice-model/docs/25-future-improvements.md)
- [Golden Dataset (30 Questions)](file:///Users/vikramsingh/Developer/ai-voice-model/docs/evaluation-dataset.md)
- [Architectural Decision Records (ADRs)](file:///Users/vikramsingh/Developer/ai-voice-model/docs/adr)

---

## 🛡️ License & Ownership
Copyright © 2026 AI Voice Assistant. All rights reserved.
