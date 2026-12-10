import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

export const CONFIG = {
  get WEBSITE_URL() { return process.env.WEBSITE_URL || 'https://keymouseit.com'; },
  get PROJECT_API_URL() { return process.env.PROJECT_API_URL || 'http://110.225.254.164:3007/api'; },
  get DATABASE_URL() { return process.env.DATABASE_URL || 'postgres://postgres:postgrespassword@localhost:5432/keymouse_ai'; },
  EMBEDDING: {
    get PROVIDER() { return process.env.EMBEDDING_PROVIDER || 'openai'; },
    get MODEL() { return process.env.EMBEDDING_MODEL || 'text-embedding-3-small'; },
    DIMENSIONS: 1536,
    MAX_BATCH_SIZE: 50,
  },
  CHUNK: {
    MAX_SIZE: 500, // max tokens
    OVERLAP: 50,  // token overlap
  },
  RETRIEVAL: {
    DEFAULT_TOP_K: 5,
    MIN_SCORE_THRESHOLD: 0.65,
  },
  ELEVENLABS: {
    get AGENT_ID() { return process.env.ELEVENLABS_AGENT_ID || ''; },
    get TOOL_SECRET() { return process.env.ELEVENLABS_TOOL_SECRET || 'keymouse_ai_tool_secret_2026'; },
  }
};

