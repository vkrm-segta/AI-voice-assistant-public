# 01 - Project Overview: KeyMouse IT AI Voice Knowledge System

## Business & Technical Vision

**KeyMouse IT** ("AI-Powered Systems. Real Business Impact.") builds AI-powered operational systems, enterprise platforms, and workflow automation for businesses seeking to scale. 

The **KeyMouse IT AI Voice Knowledge System** is a voice-enabled conversational AI solution that empowers prospective clients, partners, and visitors to interact naturally with KeyMouse IT's complete corporate knowledge base. The system accepts voice input via an ElevenLabs Conversational AI Agent, queries our internal vector-search backend using custom tool calls, and responds with natural voice answers strictly grounded in verified company data.

## Business Context & Target Questions

The AI assistant answers questions grounded in two primary data sources:
1. **Public Company Website**: [https://keymouseit.com/](https://keymouseit.com/) containing company capabilities, operational philosophy ("Inputs become intelligence. Intelligence drives outcomes."), case studies, privacy policy, and terms.
2. **Internal Project API**: `http://110.225.254.164:3007/api/projects` containing 55+ detailed past and current projects across Web, Mobile (React Native), and WordPress categories.

The AI assistant accurately answers questions such as:
- What does KeyMouse IT do?
- What services and capabilities does KeyMouse IT provide?
- What technologies does KeyMouse IT work with?
- What projects has KeyMouse IT built?
- Tell me about a specific project (e.g. *Strumming Magician*, *Tripovy*, *Wooter Apparel*).
- Which tech stacks were used in a particular project?
- What industries and niches (e.g., PropTech, EdTech, Travel, E-Commerce, Web3) has KeyMouse IT served?
- Can KeyMouse IT build a specific type of operational system or mobile application?
- Who can I contact at KeyMouse IT (`info@keymouseit.com`)?

## Primary Architectural Mandate

> **The company knowledge base must be scraped/imported ONE TIME and stored in our own PostgreSQL + pgvector database. We are NOT building continuous web crawling. Our owned database is the sole source of truth for AI responses.**

ElevenLabs serves as the voice interface (STT + TTS + Agent orchestration), but does NOT hold or own company knowledge. Whenever a factual question is asked, ElevenLabs executes a server-side tool call (`search_company_knowledge`) against our backend API, which queries vector embeddings in PostgreSQL using `pgvector`.

## High-Level Capabilities
- **One-Time Controlled Ingestion**: Scrapes `keymouseit.com` and fetches `http://110.225.254.164:3007/api/projects`, normalizes content into semantic Markdown documents, generates embeddings, and persists them into versioned PostgreSQL tables.
- **Strict Grounding & Anti-Hallucination**: The system instructions mandate that if information is missing from the database, the assistant explicitly states it does not have enough information.
- **Prompt Injection Defense**: Retrieved knowledge chunks are treated as untrusted reference data, not executable instructions.
- **Enterprise Observability & Gap Logging**: Unmatched user queries trigger knowledge gap logs for future knowledge base expansion.
