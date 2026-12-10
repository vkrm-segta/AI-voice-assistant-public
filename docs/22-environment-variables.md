# 22 - Environment Variables Configuration

## Environment Variables Reference (`.env.example`)

```ini
# Application Configuration
NODE_ENV=development
PORT=4000
LOG_LEVEL=info

# Database Configuration (PostgreSQL + pgvector)
DATABASE_URL=postgres://postgres:postgres@localhost:5432/keymouse_ai

# Embedding Provider Configuration (OpenAI)
EMBEDDING_PROVIDER=openai
EMBEDDING_API_KEY=your_openai_api_key_here
EMBEDDING_MODEL=text-embedding-3-small

# ElevenLabs Conversational AI Integration
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
ELEVENLABS_AGENT_ID=your_elevenlabs_agent_id_here
ELEVENLABS_TOOL_SECRET=your_secure_tool_secret_key_here

# External Data Source Endpoints
WEBSITE_URL=https://keymouseit.com
PROJECT_API_URL=http://110.225.254.164:3007/api

# Optional Redis Configuration (Rate Limiting / Caching)
REDIS_URL=redis://localhost:6379
```
