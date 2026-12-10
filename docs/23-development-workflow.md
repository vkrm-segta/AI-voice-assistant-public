# 23 - Development Workflow & Setup Guide

## Quick Start (Clean Machine Setup)

### 1. Prerequisites
- Node.js >= 20.x
- pnpm >= 9.x
- Docker & Docker Compose

### 2. Environment Setup
```bash
# Clone repository and enter root directory
git clone <repo-url> keymouse-ai
cd keymouse-ai

# Copy environment variables
cp .env.example .env

# Install pnpm workspace dependencies
pnpm install
```

### 3. Database Infrastructure
```bash
# Start PostgreSQL with pgvector container
docker compose up -d

# Run database schema migrations
pnpm db:migrate
```

### 4. Knowledge Base Ingestion
```bash
# Perform one-time website & project data ingestion
pnpm ingest:all
```

### 5. Launch Development Environment
```bash
# Start frontend (http://localhost:3000) and backend API (http://localhost:4000) concurrently
pnpm dev
```
