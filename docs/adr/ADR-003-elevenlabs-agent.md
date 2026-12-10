# ADR-003: ElevenLabs Conversational AI Agent Voice Integration

## Context
KeyMouse IT requires a voice-based assistant capable of natural, low-latency speech interactions with human visitors.

## Decision
We integrate **ElevenLabs Conversational AI Agent** for voice STT/TTS and session management, while routing company knowledge queries exclusively to our backend API via a custom tool (`search_company_knowledge`).

## Rationale
1. **Low Voice Latency**: ElevenLabs optimizes STT, LLM streaming, and TTS synthesis to deliver ultra-low voice response latency.
2. **Strict Grounding Boundary**: ElevenLabs does NOT store company data as its source of truth. All domain facts are fetched via HTTP tool calls to our Express backend.
3. **Decoupled Security**: Server-side tool secret validation prevents arbitrary client access to vector search endpoints.

## Consequences
- Requires an active `ELEVENLABS_AGENT_ID` and `ELEVENLABS_API_KEY` configured in `.env`.
