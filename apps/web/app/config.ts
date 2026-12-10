export const CONFIG = {
  API_URL: (process.env.NEXT_PUBLIC_API_URL || 'https://ai-voice-agent-bl5i.onrender.com').replace(/\/api\/?$/, ''),
  ELEVENLABS: {
    AGENT_ID: process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || process.env.ELEVENLABS_AGENT_ID || 'agent_3701kzwy3mn1em186g4zcgqv2xd6',
  }
} as const;
